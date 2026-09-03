import { describe, it, expect, beforeEach } from 'vitest';
import { projectService } from '../src/services/project.service';
import { targetService } from '../src/services/target.service';
import { testRunService } from '../src/services/test-run.service';
import { findingService } from '../src/services/finding.service';
import { reportService } from '../src/services/report.service';
import { fileService } from '../src/services/file.service';
import { authService } from '../src/services/auth.service';
import { seedInMemoryDb } from '../src/repositories/store';
import { AuthenticatedUser } from '../src/types';
import { getPermissionsForRole } from '../src/config/roles';
import {
  Role,
  UserStatus,
  TargetEnvironment,
  AuthorizationStatus,
  SeverityLevel,
  FindingStatus,
  ReportFormat,
} from '@prisma/client';
import fs from 'fs';
import path from 'path';

describe('Complete Security Platform Lifecycle Workflow', () => {
  let researcher: AuthenticatedUser;
  let attacker: AuthenticatedUser;

  beforeEach(async () => {
    seedInMemoryDb();

    const regLead = await authService.register(
      'lead.researcher@securitylab.internal',
      'StrongPassword123!',
      'Lead Researcher'
    );
    researcher = regLead.user;

    const regRogue = await authService.register(
      'rogue@securitylab.internal',
      'StrongPassword123!',
      'Rogue Researcher'
    );
    attacker = regRogue.user;
  });

  it('executes full project, target, test, finding, report, file, and profile workflows', async () => {
    // 1. Profile Update
    const updatedUser = await authService.updateProfile(
      researcher.id,
      'Senior Security Architect'
    );
    expect(updatedUser.displayName).toBe('Senior Security Architect');

    // 2. Project Creation
    const project = await projectService.createProject(researcher, {
      name: 'Cloud Payment Gateway Security Audit',
      description: 'Comprehensive OWASP WSTG evaluation',
    });
    expect(project.id).toBeDefined();

    // 3. Target Creation & Scoping
    const target = await targetService.createTarget(researcher, project.id, {
      name: 'Staging API Endpoint',
      url: 'https://staging.example.com',
      environment: TargetEnvironment.STAGING,
      authorizedScope: '*.example.com/*',
      notes: 'Authorized under RoE v2.1',
    });
    expect(target.id).toBeDefined();
    expect(target.authorizationStatus).toBe(AuthorizationStatus.PENDING);

    // 4. Target Authorization
    const authorizedTarget = await targetService.updateAuthorization(researcher, target.id, {
      authorizationStatus: AuthorizationStatus.AUTHORIZED,
      notes: 'Signed contract verified by legal',
    });
    expect(authorizedTarget.authorizationStatus).toBe(AuthorizationStatus.AUTHORIZED);

    // 5. Target Update
    const modifiedTarget = await targetService.updateTarget(researcher, target.id, {
      notes: 'RoE verified and approved',
    });
    expect(modifiedTarget.notes).toBe('RoE verified and approved');

    // 6. Security Test Initiation (runs SecurityEngine with safe mock/real response)
    const runResult = await testRunService.initiateTestRun(
      researcher,
      project.id,
      target.id,
      'WSTG-CONF-08' // Content Security Policy check
    );
    expect(runResult.testRun.id).toBeDefined();
    expect(runResult.testRun.status).toBe('COMPLETED');

    // 7. Manual Finding Creation
    const manualFinding = await findingService.createFinding(researcher, project.id, {
      targetId: target.id,
      title: 'Missing HSTS Security Header',
      description: 'The HTTP Strict-Transport-Security header was not detected in server responses.',
      severity: SeverityLevel.MEDIUM,
      wstgId: 'WSTG-CONF-07',
      affectedUrl: 'https://staging.example.com/api',
      remediation: 'Implement Strict-Transport-Security with max-age=31536000; includeSubDomains',
      status: FindingStatus.OPEN,
    });
    expect(manualFinding.id).toBeDefined();
    expect(manualFinding.severity).toBe(SeverityLevel.MEDIUM);

    // 8. Update Finding Status
    const triagedFinding = await findingService.updateFindingStatus(
      researcher,
      manualFinding.id,
      FindingStatus.CONFIRMED
    );
    expect(triagedFinding.status).toBe(FindingStatus.CONFIRMED);

    // 9. Report Generation
    const report = await reportService.generateReport(
      researcher,
      project.id,
      'Executive Security Assessment Report',
      'OWASP Web Security Testing Guide (WSTG v4.2)',
      ReportFormat.MARKDOWN
    );
    expect(report.id).toBeDefined();
    expect(report.content).toContain('Executive Security Assessment Report');
    expect(report.findingsCount).toBeGreaterThanOrEqual(1);

    // 10. File Upload & Verification
    const dummyFile: Express.Multer.File = {
      fieldname: 'file',
      originalname: 'poc_exploit.py',
      encoding: '7bit',
      mimetype: 'text/x-python',
      size: 42,
      destination: path.join(process.cwd(), 'uploads'),
      filename: 'test_poc.py',
      path: path.join(process.cwd(), 'uploads', 'test_poc.py'),
      buffer: Buffer.from('print("Proof of concept execution trace")'),
      stream: null as any,
    };
    // Ensure dir and file exist for test
    if (!fs.existsSync(dummyFile.destination)) {
      fs.mkdirSync(dummyFile.destination, { recursive: true });
    }
    fs.writeFileSync(dummyFile.path, dummyFile.buffer);

    const asset = await fileService.saveUploadedAsset(researcher, project.id, dummyFile);
    expect(asset.id).toBeDefined();
    expect(asset.originalFilename).toBe('poc_exploit.py');

    // 11. Delete File Asset
    await fileService.deleteAsset(researcher, asset.id);

    // 12. Delete Report
    await reportService.deleteReport(researcher, report.id);

    // 13. Delete Finding
    await findingService.deleteFinding(researcher, manualFinding.id);

    // 14. Target Delete
    await targetService.deleteTarget(researcher, target.id);

    // 15. Verify IDOR blocking when foreign researcher attempts to tamper
    await expect(
      findingService.createFinding(attacker, project.id, {
        targetId: target.id,
        title: 'Unauthorized injection',
        description: 'Attack attempt',
        severity: SeverityLevel.HIGH,
      })
    ).rejects.toThrow('FORBIDDEN_PROJECT_ACCESS');
  });
});
