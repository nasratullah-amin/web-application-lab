import {
  TestRunStatus,
  AuditOutcome,
  AuthorizationStatus,
} from '@prisma/client';
import {
  SecurityTestExecutionResult,
  SecurityTestFindingDraft,
  AuthenticatedUser,
} from '../types';
import {
  securityTestRepository,
  targetRepository,
  projectRepository,
  testRunRepository,
  findingRepository,
  auditRepository,
} from '../repositories';
import { SsrfGuard } from './ssrf-guard';
import { runHstsAndHeadersTest } from './tests/hsts-headers';
import { runFingerprintTest } from './tests/fingerprint-headers';
import { runSensitiveFilesProbe } from './tests/sensitive-files';
import { runCookieSecurityTest } from './tests/cookie-security';
import { runHttpMethodsTest } from './tests/http-methods';
import { runCorsPolicyTest } from './tests/cors-policy';

export class SecurityEngine {
  static async executeTest(
    testRunId: string,
    user: AuthenticatedUser
  ): Promise<SecurityTestExecutionResult> {
    const startTime = Date.now();
    const logMessages: string[] = [];

    // 1. Fetch TestRun
    const testRun = await testRunRepository.findById(testRunId);
    if (!testRun) {
      throw new Error('TEST_RUN_NOT_FOUND');
    }

    // 2. Fetch Project & Verify Ownership/Access
    const project = await projectRepository.findById(testRun.projectId);
    if (!project) {
      throw new Error('PROJECT_NOT_FOUND');
    }

    if (user.role !== 'ADMIN' && project.ownerId !== user.id) {
      await auditRepository.log({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'security_test:execute:unauthorized',
        resourceType: 'Project',
        resourceId: project.id,
        outcome: AuditOutcome.DENIED,
        metadata: { reason: 'Unauthorized access attempt to project' },
      });
      throw new Error('FORBIDDEN_PROJECT_ACCESS');
    }

    // 3. Fetch Target & Verify Authorization Boundary
    const target = await targetRepository.findById(testRun.targetId);
    if (!target) {
      throw new Error('TARGET_NOT_FOUND');
    }

    if (target.authorizationStatus !== AuthorizationStatus.AUTHORIZED) {
      const errorMsg = `Execution blocked: Target "${target.name}" (${target.url}) is not authorized for testing. Current authorization status: ${target.authorizationStatus}`;
      logMessages.push(`[AUTHORIZATION DENIED] ${errorMsg}`);

      await testRunRepository.update(testRunId, {
        status: TestRunStatus.FAILED,
        errorDetails: errorMsg,
        executionLog: { messages: logMessages, durationMs: Date.now() - startTime } as any,
        completedAt: new Date(),
      });

      await auditRepository.log({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'security_test:execute:blocked',
        resourceType: 'Target',
        resourceId: target.id,
        outcome: AuditOutcome.DENIED,
        metadata: {
          targetId: target.id,
          targetUrl: target.url,
          authorizationStatus: target.authorizationStatus,
        },
      });

      return {
        testId: testRun.securityTestId,
        targetId: target.id,
        status: TestRunStatus.FAILED,
        resultSummary: 'Target not authorized for security testing.',
        errorDetails: errorMsg,
        findings: [],
        executionLog: { messages: logMessages, durationMs: Date.now() - startTime },
      };
    }

    // 4. Fetch SecurityTest Definition
    const testDef = await securityTestRepository.findById(testRun.securityTestId);
    if (!testDef || !testDef.enabled) {
      throw new Error('SECURITY_TEST_NOT_AVAILABLE');
    }

    // 5. SSRF Defense Validation
    logMessages.push(`[SSRF Guard] Performing deep SSRF checks on ${target.url}`);
    const ssrfCheck = await SsrfGuard.validateUrl(target.url);
    if (!ssrfCheck.valid) {
      const ssrfMsg = `SSRF Guard blocked request to ${target.url}: ${ssrfCheck.reason}`;
      logMessages.push(`[SSRF Guard Blocked] ${ssrfMsg}`);

      await testRunRepository.update(testRunId, {
        status: TestRunStatus.FAILED,
        errorDetails: ssrfMsg,
        executionLog: { messages: logMessages, durationMs: Date.now() - startTime } as any,
        completedAt: new Date(),
      });

      await auditRepository.log({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'security_test:ssrf:blocked',
        resourceType: 'Target',
        resourceId: target.id,
        outcome: AuditOutcome.DENIED,
        metadata: {
          targetUrl: target.url,
          reason: ssrfCheck.reason,
        },
      });

      return {
        testId: testDef.id,
        targetId: target.id,
        status: TestRunStatus.FAILED,
        resultSummary: 'Execution halted by SSRF defense engine.',
        errorDetails: ssrfMsg,
        findings: [],
        executionLog: { messages: logMessages, durationMs: Date.now() - startTime },
      };
    }

    // 6. Transition status to RUNNING
    await testRunRepository.update(testRunId, {
      status: TestRunStatus.RUNNING,
      startedAt: new Date(),
    });

    logMessages.push(
      `[Engine] Executing test ${testDef.id} (${testDef.name}) [Policy: ${testDef.executionPolicy}] against ${target.url}`
    );

    // 7. Execute Test Handler
    let findingsDrafts: SecurityTestFindingDraft[] = [];
    try {
      switch (testDef.id) {
        case 'WSTG-CONF-07': {
          const res = await runHstsAndHeadersTest(target.url);
          findingsDrafts = res.findings;
          logMessages.push(...res.log);
          break;
        }
        case 'WSTG-INFO-02': {
          const res = await runFingerprintTest(target.url);
          findingsDrafts = res.findings;
          logMessages.push(...res.log);
          break;
        }
        case 'WSTG-CONF-05': {
          const res = await runSensitiveFilesProbe(target.url);
          findingsDrafts = res.findings;
          logMessages.push(...res.log);
          break;
        }
        case 'WSTG-SESS-02': {
          const res = await runCookieSecurityTest(target.url);
          findingsDrafts = res.findings;
          logMessages.push(...res.log);
          break;
        }
        case 'WSTG-APIT-01': {
          const res = await runHttpMethodsTest(target.url);
          findingsDrafts = res.findings;
          logMessages.push(...res.log);
          break;
        }
        case 'WSTG-CONF-08':
        case 'WSTG-INPV-05': {
          const res = await runCorsPolicyTest(target.url);
          findingsDrafts = res.findings;
          logMessages.push(...res.log);
          break;
        }
        default:
          throw new Error(`Unrecognized test identifier: ${testDef.id}`);
      }

      // 8. Persist Findings into Database
      for (const draft of findingsDrafts) {
        await findingRepository.create({
          projectId: project.id,
          targetId: target.id,
          testRunId: testRun.id,
          title: draft.title,
          description: draft.description,
          severity: draft.severity,
          confidence: draft.confidence,
          cvssScore: draft.cvssScore,
          wstgId: draft.wstgId,
          affectedUrl: draft.affectedUrl,
          evidence: draft.evidence,
          remediation: draft.remediation,
          references: draft.references,
          createdById: user.id,
        });
      }

      const durationMs = Date.now() - startTime;
      const summary = `Completed successfully in ${durationMs}ms. Identified ${findingsDrafts.length} finding(s).`;
      logMessages.push(`[Engine] ${summary}`);

      // 9. Update TestRun Status to COMPLETED
      await testRunRepository.update(testRunId, {
        status: TestRunStatus.COMPLETED,
        resultSummary: summary,
        completedAt: new Date(),
        executionLog: { messages: logMessages, durationMs } as any,
      });

      // 10. Write Audit Log
      await auditRepository.log({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'security_test:execute:completed',
        resourceType: 'TestRun',
        resourceId: testRun.id,
        outcome: AuditOutcome.SUCCESS,
        metadata: {
          testId: testDef.id,
          targetId: target.id,
          findingsCount: findingsDrafts.length,
          durationMs,
        },
      });

      return {
        testId: testDef.id,
        targetId: target.id,
        status: TestRunStatus.COMPLETED,
        resultSummary: summary,
        findings: findingsDrafts,
        executionLog: { messages: logMessages, durationMs },
      };
    } catch (err: any) {
      const durationMs = Date.now() - startTime;
      const errorMsg = err.message || 'Unknown test execution error';
      logMessages.push(`[Engine Failure] ${errorMsg}`);

      await testRunRepository.update(testRunId, {
        status: TestRunStatus.FAILED,
        errorDetails: errorMsg,
        completedAt: new Date(),
        executionLog: { messages: logMessages, durationMs } as any,
      });

      await auditRepository.log({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'security_test:execute:failed',
        resourceType: 'TestRun',
        resourceId: testRun.id,
        outcome: AuditOutcome.FAILURE,
        metadata: {
          testId: testDef.id,
          targetId: target.id,
          error: errorMsg,
        },
      });

      return {
        testId: testDef.id,
        targetId: target.id,
        status: TestRunStatus.FAILED,
        resultSummary: 'Security test execution failed.',
        errorDetails: errorMsg,
        findings: [],
        executionLog: { messages: logMessages, durationMs },
      };
    }
  }
}
