import { TestRun } from '@prisma/client';
import { testRunRepository } from '../repositories/test-run.repository';
import { projectService } from './project.service';
import { targetService } from './target.service';
import { SecurityEngine } from '../security/engine';
import { AuthenticatedUser, PaginatedResult, SecurityTestExecutionResult } from '../types';

export class TestRunService {
  async initiateTestRun(
    user: AuthenticatedUser,
    projectId: string,
    targetId: string,
    securityTestId: string
  ): Promise<{ testRun: TestRun; result: SecurityTestExecutionResult }> {
    // 1. Resolve project through authorization-aware project service (enforces ownership & RBAC)
    await projectService.getProject(user, projectId);

    // 2. Verify target exists and belongs to the project
    const target = await targetService.getTarget(user, targetId);
    if (target.projectId !== projectId) {
      throw new Error('TARGET_NOT_FOUND');
    }

    // 3. Create TestRun record in database
    const testRun = await testRunRepository.create({
      projectId,
      targetId,
      securityTestId,
      initiatedById: user.id,
    });

    // 4. Hand off to SecurityEngine orchestrator
    const result = await SecurityEngine.executeTest(testRun.id, user);

    const refreshedRun = await testRunRepository.findById(testRun.id);
    return { testRun: refreshedRun || testRun, result };
  }

  async getTestRun(user: AuthenticatedUser, testRunId: string): Promise<TestRun> {
    const testRun = await testRunRepository.findById(testRunId);
    if (!testRun) {
      throw new Error('TEST_RUN_NOT_FOUND');
    }

    // Verify project access through project service
    await projectService.getProject(user, testRun.projectId);
    return testRun;
  }

  async listTestRuns(
    user: AuthenticatedUser,
    projectId: string,
    page = 1,
    limit = 25
  ): Promise<PaginatedResult<TestRun>> {
    // 1. Verify project existence and user authorization (IDOR / BOLA prevention)
    await projectService.getProject(user, projectId);

    // 2. Query test runs only after authorization succeeds
    const result = await testRunRepository.listByProject(projectId, page, limit);

    return {
      data: result.testRuns,
      pagination: {
        total: result.total,
        page,
        limit,
        totalPages: Math.ceil(result.total / limit) || 1,
      },
    };
  }
}

export const testRunService = new TestRunService();
