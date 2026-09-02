import { TestRun, TestRunStatus, Prisma } from '@prisma/client';
import { getPrismaClient, isDatabaseConnected } from '../database/prisma';
import { memoryDb } from './store';
import crypto from 'crypto';

export class TestRunRepository {
  async create(data: {
    projectId: string;
    targetId: string;
    securityTestId: string;
    initiatedById: string;
  }): Promise<TestRun> {
    const id = crypto.randomUUID();
    const run: TestRun = {
      id,
      projectId: data.projectId,
      targetId: data.targetId,
      securityTestId: data.securityTestId,
      initiatedById: data.initiatedById,
      status: TestRunStatus.QUEUED,
      resultSummary: null,
      errorDetails: null,
      executionLog: null,
      startedAt: null,
      completedAt: null,
      createdAt: new Date(),
    };

    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().testRun.create({
          data,
        });
      } catch {
        // Fallback
      }
    }

    memoryDb.testRuns.set(run.id, run);
    return run;
  }

  async findById(id: string): Promise<TestRun | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().testRun.findUnique({
          where: { id },
        });
      } catch {
        // Fallback
      }
    }
    return memoryDb.testRuns.get(id) || null;
  }

  async update(id: string, data: Partial<TestRun>): Promise<TestRun | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().testRun.update({
          where: { id },
          data: data as Prisma.TestRunUncheckedUpdateInput,
        });
      } catch {
        // Fallback
      }
    }

    const existing = memoryDb.testRuns.get(id);
    if (!existing) return null;

    const updated: TestRun = {
      ...existing,
      ...data,
    };
    memoryDb.testRuns.set(id, updated);
    return updated;
  }

  async listByProject(
    projectId: string,
    page = 1,
    limit = 25
  ): Promise<{ testRuns: TestRun[]; total: number }> {
    const skip = (page - 1) * limit;

    if (isDatabaseConnected()) {
      try {
        const client = getPrismaClient();
        const [testRuns, total] = await Promise.all([
          client.testRun.findMany({
            where: { projectId },
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
          }),
          client.testRun.count({ where: { projectId } }),
        ]);
        return { testRuns, total };
      } catch {
        // Fallback
      }
    }

    const filtered = Array.from(memoryDb.testRuns.values())
      .filter((r) => r.projectId === projectId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return {
      testRuns: filtered.slice(skip, skip + limit),
      total: filtered.length,
    };
  }
}

export const testRunRepository = new TestRunRepository();
