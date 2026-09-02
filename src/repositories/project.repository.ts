import { Project, ProjectStatus } from '@prisma/client';
import { getPrismaClient, isDatabaseConnected } from '../database/prisma';
import { memoryDb } from './store';
import crypto from 'crypto';

export class ProjectRepository {
  async create(data: { name: string; description?: string; ownerId: string }): Promise<Project> {
    const id = crypto.randomUUID();
    const project: Project = {
      id,
      name: data.name.trim(),
      description: data.description ? data.description.trim() : null,
      ownerId: data.ownerId,
      status: ProjectStatus.ACTIVE,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().project.create({
          data: {
            name: project.name,
            description: project.description,
            ownerId: project.ownerId,
          },
        });
      } catch {
        // Fallback
      }
    }

    memoryDb.projects.set(project.id, project);
    return project;
  }

  async findById(id: string): Promise<Project | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().project.findUnique({
          where: { id },
        });
      } catch {
        // Fallback
      }
    }
    return memoryDb.projects.get(id) || null;
  }

  async listByOwner(
    ownerId: string,
    page = 1,
    limit = 25
  ): Promise<{ projects: Project[]; total: number }> {
    const skip = (page - 1) * limit;

    if (isDatabaseConnected()) {
      try {
        const client = getPrismaClient();
        const [projects, total] = await Promise.all([
          client.project.findMany({
            where: { ownerId },
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
          }),
          client.project.count({ where: { ownerId } }),
        ]);
        return { projects, total };
      } catch {
        // Fallback
      }
    }

    const filtered = Array.from(memoryDb.projects.values())
      .filter((p) => p.ownerId === ownerId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return {
      projects: filtered.slice(skip, skip + limit),
      total: filtered.length,
    };
  }

  async listAll(
    page = 1,
    limit = 25
  ): Promise<{ projects: Project[]; total: number }> {
    const skip = (page - 1) * limit;

    if (isDatabaseConnected()) {
      try {
        const client = getPrismaClient();
        const [projects, total] = await Promise.all([
          client.project.findMany({
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
          }),
          client.project.count(),
        ]);
        return { projects, total };
      } catch {
        // Fallback
      }
    }

    const all = Array.from(memoryDb.projects.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );

    return {
      projects: all.slice(skip, skip + limit),
      total: all.length,
    };
  }

  async update(id: string, data: Partial<Project>): Promise<Project | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().project.update({
          where: { id },
          data: {
            ...data,
            updatedAt: new Date(),
          },
        });
      } catch {
        // Fallback
      }
    }

    const existing = memoryDb.projects.get(id);
    if (!existing) return null;

    const updated: Project = {
      ...existing,
      ...data,
      updatedAt: new Date(),
    };
    memoryDb.projects.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    if (isDatabaseConnected()) {
      try {
        await getPrismaClient().project.delete({
          where: { id },
        });
        return true;
      } catch {
        // Fallback
      }
    }

    // Cascade in memoryDb
    const existed = memoryDb.projects.delete(id);
    if (existed) {
      // Remove associated targets
      for (const [tId, target] of memoryDb.targets.entries()) {
        if (target.projectId === id) memoryDb.targets.delete(tId);
      }
      // Remove associated test runs
      for (const [rId, run] of memoryDb.testRuns.entries()) {
        if (run.projectId === id) memoryDb.testRuns.delete(rId);
      }
      // Remove associated findings
      for (const [fId, finding] of memoryDb.findings.entries()) {
        if (finding.projectId === id) memoryDb.findings.delete(fId);
      }
      // Remove associated reports
      for (const [rpId, rep] of memoryDb.reports.entries()) {
        if (rep.projectId === id) memoryDb.reports.delete(rpId);
      }
    }
    return existed;
  }
}

export const projectRepository = new ProjectRepository();
