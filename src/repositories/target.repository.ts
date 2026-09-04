import { Target, TargetEnvironment, AuthorizationStatus } from '@prisma/client';
import { getPrismaClient, isDatabaseConnected } from '../database/prisma';
import { memoryDb } from './store';
import crypto from 'crypto';

export class TargetRepository {
  async create(data: {
    projectId: string;
    name: string;
    url: string;
    environment?: TargetEnvironment;
    authorizationStatus?: AuthorizationStatus;
    authorizedScope?: string;
    notes?: string;
  }): Promise<Target> {
    const id = crypto.randomUUID();
    const target: Target = {
      id,
      projectId: data.projectId,
      name: data.name.trim(),
      url: data.url.trim(),
      environment: data.environment || TargetEnvironment.LAB,
      authorizationStatus: data.authorizationStatus || AuthorizationStatus.PENDING,
      authorizedScope: data.authorizedScope?.trim() || null,
      notes: data.notes?.trim() || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().target.create({
          data: {
            projectId: target.projectId,
            name: target.name,
            url: target.url,
            environment: target.environment,
            authorizationStatus: target.authorizationStatus,
            authorizedScope: target.authorizedScope,
            notes: target.notes,
          },
        });
      } catch {
      }
    }

    memoryDb.targets.set(target.id, target);
    return target;
  }

  async findById(id: string): Promise<Target | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().target.findUnique({
          where: { id },
        });
      } catch {
      }
    }
    return memoryDb.targets.get(id) || null;
  }

  async listByProject(
    projectId: string,
    page = 1,
    limit = 25
  ): Promise<{ targets: Target[]; total: number }> {
    const skip = (page - 1) * limit;

    if (isDatabaseConnected()) {
      try {
        const client = getPrismaClient();
        const [targets, total] = await Promise.all([
          client.target.findMany({
            where: { projectId },
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
          }),
          client.target.count({ where: { projectId } }),
        ]);
        return { targets, total };
      } catch {
      }
    }

    const filtered = Array.from(memoryDb.targets.values())
      .filter((t) => t.projectId === projectId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return {
      targets: filtered.slice(skip, skip + limit),
      total: filtered.length,
    };
  }

  async update(id: string, data: Partial<Target>): Promise<Target | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().target.update({
          where: { id },
          data: {
            ...data,
            updatedAt: new Date(),
          },
        });
      } catch {
      }
    }

    const existing = memoryDb.targets.get(id);
    if (!existing) return null;

    const updated: Target = {
      ...existing,
      ...data,
      updatedAt: new Date(),
    };
    memoryDb.targets.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    if (isDatabaseConnected()) {
      try {
        await getPrismaClient().target.delete({
          where: { id },
        });
        return true;
      } catch {
      }
    }

    const existed = memoryDb.targets.delete(id);
    if (existed) {
      for (const [rId, run] of memoryDb.testRuns.entries()) {
        if (run.targetId === id) memoryDb.testRuns.delete(rId);
      }
      for (const [fId, finding] of memoryDb.findings.entries()) {
        if (finding.targetId === id) memoryDb.findings.delete(fId);
      }
    }
    return existed;
  }
}

export const targetRepository = new TargetRepository();
