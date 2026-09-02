import { describe, it, expect, beforeEach } from 'vitest';
import { projectService } from '../src/services/project.service';
import { targetService } from '../src/services/target.service';
import { testRunService } from '../src/services/test-run.service';
import { seedInMemoryDb } from '../src/repositories/store';
import { AuthenticatedUser } from '../src/types';
import { getPermissionsForRole } from '../src/config/roles';
import { Role, UserStatus, TargetEnvironment, AuthorizationStatus } from '@prisma/client';
import { WSTG_CATALOG, getWstgDetails } from '../src/wstg';
import { DEFAULT_SECURITY_TESTS } from '../src/security/default-tests';

describe('Security Testing Engine & WSTG Alignment', () => {
  const adminUser: AuthenticatedUser = {
    id: 'u-admin-engine-0001',
    email: 'admin.engine@lab.internal',
    displayName: 'Admin Engine',
    role: Role.ADMIN,
    status: UserStatus.ACTIVE,
    permissions: getPermissionsForRole(Role.ADMIN),
  };

  const researcherUser: AuthenticatedUser = {
    id: 'u-researcher-engine-0002',
    email: 'researcher.engine@lab.internal',
    displayName: 'Researcher Engine',
    role: Role.RESEARCHER,
    status: UserStatus.ACTIVE,
    permissions: getPermissionsForRole(Role.RESEARCHER),
  };

  beforeEach(() => {
    seedInMemoryDb();
  });

  describe('WSTG Canonical Identifier Alignment (Phase 2)', () => {
    it('aligns WSTG-CONF-08 across catalog, default tests, and engine', () => {
      const defaultTest = DEFAULT_SECURITY_TESTS.find((t) => t.id === 'WSTG-CONF-08');
      expect(defaultTest).toBeDefined();
      expect(defaultTest?.wstgId).toBe('WSTG-CONF-08');
      expect(defaultTest?.name).toMatch(/Cross-Origin Resource Sharing/i);

      const catalogEntry = getWstgDetails('WSTG-CONF-08');
      expect(catalogEntry).toBeDefined();
      expect(catalogEntry?.wstgId).toBe('WSTG-CONF-08');
      expect(catalogEntry?.category).toMatch(/Configuration/i);

      // Verify alias fallback works safely
      const aliasEntry = getWstgDetails('WSTG-INPV-05');
      expect(aliasEntry).toBeDefined();
      expect(aliasEntry?.wstgId).toBe('WSTG-CONF-08');
    });
  });

  describe('Target Authorization Pre-Condition Enforcement', () => {
    it('blocks execution when target authorization status is PENDING', async () => {
      const project = await projectService.createProject(researcherUser, {
        name: 'Unverified Assessment Scope',
      });

      const target = await targetService.createTarget(researcherUser, project.id, {
        name: 'Pending Target',
        url: 'https://staging.example.com',
        environment: TargetEnvironment.STAGING,
      });

      expect(target.authorizationStatus).toBe(AuthorizationStatus.PENDING);

      const { testRun, result } = await testRunService.initiateTestRun(
        researcherUser,
        project.id,
        target.id,
        'WSTG-CONF-08'
      );

      expect(result.status).toBe('FAILED');
      expect(result.errorDetails).toMatch(/not authorized for testing/i);
      expect(testRun.status).toBe('FAILED');
    });

    it('blocks execution when target URL triggers SSRF guard defenses', async () => {
      const project = await projectService.createProject(adminUser, {
        name: 'SSRF Attack Simulation Scope',
      });

      const targetRepo = (await import('../src/repositories/target.repository')).targetRepository;
      const ssrfTarget = await targetRepo.create({
        projectId: project.id,
        name: 'Malicious Cloud Metadata Target',
        url: 'http://169.254.169.254/latest/meta-data/',
        environment: TargetEnvironment.INTERNAL,
        authorizationStatus: AuthorizationStatus.AUTHORIZED,
        authorizedScope: 'http://169.254.169.254',
      });

      const { testRun, result } = await testRunService.initiateTestRun(
        adminUser,
        project.id,
        ssrfTarget.id,
        'WSTG-CONF-08'
      );

      expect(result.status).toBe('FAILED');
      expect(result.errorDetails).toMatch(/SSRF Guard blocked/i);
      expect(testRun.status).toBe('FAILED');
    });
  });

  describe('Safe Test Execution Dispatch', () => {
    it('dispatches WSTG-CONF-08 and produces structured findings against an authorized target', async () => {
      const project = await projectService.createProject(adminUser, {
        name: 'CORS Audit Engagement',
      });

      const targetRepo = (await import('../src/repositories/target.repository')).targetRepository;
      const target = await targetRepo.create({
        projectId: project.id,
        name: 'Public Test Site',
        url: 'https://example.com',
        environment: TargetEnvironment.LAB,
        authorizationStatus: AuthorizationStatus.AUTHORIZED,
        authorizedScope: 'https://example.com',
      });

      const { testRun, result } = await testRunService.initiateTestRun(
        adminUser,
        project.id,
        target.id,
        'WSTG-CONF-08'
      );

      expect(result.status).toBe('COMPLETED');
      expect(result.testId).toBe('WSTG-CONF-08');
      expect(result.executionLog.messages.some((m) => m.includes('WSTG-CONF-08'))).toBe(true);
      expect(testRun.status).toBe('COMPLETED');
    });
  });
});
