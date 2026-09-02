import { describe, it, expect, beforeEach } from 'vitest';
import { projectService } from '../src/services/project.service';
import { targetService } from '../src/services/target.service';
import { testRunService } from '../src/services/test-run.service';
import { seedInMemoryDb } from '../src/repositories/store';
import { AuthenticatedUser } from '../src/types';
import { getPermissionsForRole } from '../src/config/roles';
import { Role, UserStatus, TargetEnvironment } from '@prisma/client';

describe('RBAC & IDOR / BOLA Protections', () => {
  let adminUser: AuthenticatedUser;
  let researcherUser1: AuthenticatedUser;
  let researcherUser2: AuthenticatedUser;

  beforeEach(() => {
    seedInMemoryDb();

    adminUser = {
      id: 'admin-1',
      email: 'admin@lab.internal',
      displayName: 'Administrator',
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
      permissions: getPermissionsForRole(Role.ADMIN),
    };

    researcherUser1 = {
      id: 'researcher-1',
      email: 'alice@lab.internal',
      displayName: 'Alice Researcher',
      role: Role.RESEARCHER,
      status: UserStatus.ACTIVE,
      permissions: getPermissionsForRole(Role.RESEARCHER),
    };

    researcherUser2 = {
      id: 'researcher-2',
      email: 'bob@lab.internal',
      displayName: 'Bob Researcher',
      role: Role.RESEARCHER,
      status: UserStatus.ACTIVE,
      permissions: getPermissionsForRole(Role.RESEARCHER),
    };
  });

  it('allows a researcher to create and manage their own project', async () => {
    const project = await projectService.createProject(researcherUser1, {
      name: 'Project Alpha Assessment',
      description: 'Authorized penetration test for Alpha app',
    });

    expect(project.id).toBeDefined();
    expect(project.ownerId).toBe(researcherUser1.id);

    const fetched = await projectService.getProject(researcherUser1, project.id);
    expect(fetched.id).toBe(project.id);
  });

  it('blocks IDOR attempts by another user attempting to access foreign projects', async () => {
    // Alice creates project
    const aliceProject = await projectService.createProject(researcherUser1, {
      name: "Alice's Secret Project",
    });

    // Bob tries to view Alice's project (BOLA/IDOR attempt)
    await expect(
      projectService.getProject(researcherUser2, aliceProject.id)
    ).rejects.toThrow('FORBIDDEN_PROJECT_ACCESS');

    // Bob tries to modify Alice's project
    await expect(
      projectService.updateProject(researcherUser2, aliceProject.id, {
        name: 'Hijacked Name',
      })
    ).rejects.toThrow('FORBIDDEN_PROJECT_ACCESS');

    // Bob tries to delete Alice's project
    await expect(
      projectService.deleteProject(researcherUser2, aliceProject.id)
    ).rejects.toThrow('FORBIDDEN_PROJECT_ACCESS');
  });

  it('allows system administrator full oversight across projects', async () => {
    const aliceProject = await projectService.createProject(researcherUser1, {
      name: "Alice's Research Scope",
    });

    const adminFetch = await projectService.getProject(adminUser, aliceProject.id);
    expect(adminFetch.id).toBe(aliceProject.id);
  });

  it('enforces target boundary within project ownership', async () => {
    const aliceProject = await projectService.createProject(researcherUser1, {
      name: "Alice's API",
    });

    const target = await targetService.createTarget(researcherUser1, aliceProject.id, {
      name: 'Staging Server',
      url: 'https://staging.example.com',
      environment: TargetEnvironment.LAB,
    });

    expect(target.authorizationStatus).toBe('PENDING');

    // Bob cannot add a target to Alice's project
    await expect(
      targetService.createTarget(researcherUser2, aliceProject.id, {
        name: 'Malicious Injected Target',
        url: 'https://attacker.example.com',
      })
    ).rejects.toThrow('FORBIDDEN_PROJECT_ACCESS');
  });

  describe('TestRun BOLA / IDOR Defense (Phase 1 Regression)', () => {
    it('allows project owner to list their own test runs', async () => {
      const aliceProject = await projectService.createProject(researcherUser1, {
        name: "Alice's Project",
      });

      const runs = await testRunService.listTestRuns(researcherUser1, aliceProject.id);
      expect(runs.data).toBeDefined();
      expect(runs.pagination.total).toBe(0);
    });

    it('allows administrator to list test runs across any project', async () => {
      const aliceProject = await projectService.createProject(researcherUser1, {
        name: "Alice's Internal Assessment",
      });

      const adminRuns = await testRunService.listTestRuns(adminUser, aliceProject.id);
      expect(adminRuns.data).toBeDefined();
    });

    it('rejects unauthorized user from listing another user project test runs with FORBIDDEN_PROJECT_ACCESS', async () => {
      const aliceProject = await projectService.createProject(researcherUser1, {
        name: "Alice's Private Engagement",
      });

      // Bob (researcherUser2) attempts to list test runs of Alice's project
      await expect(
        testRunService.listTestRuns(researcherUser2, aliceProject.id)
      ).rejects.toThrow('FORBIDDEN_PROJECT_ACCESS');
    });

    it('rejects listing test runs for non-existent projects with PROJECT_NOT_FOUND', async () => {
      const nonExistentId = '00000000-0000-0000-0000-000000000000';
      await expect(
        testRunService.listTestRuns(researcherUser1, nonExistentId)
      ).rejects.toThrow('PROJECT_NOT_FOUND');
    });

    it('rejects test execution on foreign projects with FORBIDDEN_PROJECT_ACCESS', async () => {
      const aliceProject = await projectService.createProject(researcherUser1, {
        name: "Alice's Target Scope",
      });

      const target = await targetService.createTarget(researcherUser1, aliceProject.id, {
        name: 'Internal Scope',
        url: 'https://authorized.example.com',
      });

      // Bob attempts to initiate a test run on Alice's project/target
      await expect(
        testRunService.initiateTestRun(
          researcherUser2,
          aliceProject.id,
          target.id,
          'WSTG-CONF-08'
        )
      ).rejects.toThrow('FORBIDDEN_PROJECT_ACCESS');
    });
  });
});
