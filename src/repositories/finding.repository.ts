import { Finding, FindingStatus, SeverityLevel, ConfidenceLevel, Prisma } from '@prisma/client';
import { getPrismaClient, isDatabaseConnected } from '../database/prisma';
import { memoryDb } from './store';
import crypto from 'crypto';

export class FindingRepository {
  async create(data: {
    projectId: string;
    targetId: string;
    testRunId?: string;
    title: string;
    description: string;
    severity: SeverityLevel;
    confidence?: ConfidenceLevel;
    cvssScore?: number;
    wstgId?: string;
    affectedUrl?: string;
    evidence?: any;
    remediation?: string;
    references?: string;
    status?: FindingStatus;
    createdById: string;
  }): Promise<Finding> {
    const id = crypto.randomUUID();
    const finding: Finding = {
      id,
      projectId: data.projectId,
      targetId: data.targetId,
      testRunId: data.testRunId || null,
      title: data.title.trim(),
      description: data.description.trim(),
      severity: data.severity,
      confidence: data.confidence || ConfidenceLevel.FIRM,
      cvssScore: data.cvssScore !== undefined ? data.cvssScore : null,
      wstgId: data.wstgId || null,
      affectedUrl: data.affectedUrl || null,
      evidence: data.evidence || null,
      remediation: data.remediation || null,
      references: data.references || null,
      status: data.status || FindingStatus.OPEN,
      createdById: data.createdById,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().finding.create({
          data,
        });
      } catch {
        // Fallback
      }
    }

    memoryDb.findings.set(finding.id, finding);
    return finding;
  }

  async findById(id: string): Promise<Finding | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().finding.findUnique({
          where: { id },
        });
      } catch {
        // Fallback
      }
    }
    return memoryDb.findings.get(id) || null;
  }

  async listByProject(
    projectId: string,
    filters?: { severity?: SeverityLevel; status?: FindingStatus },
    page = 1,
    limit = 25
  ): Promise<{ findings: Finding[]; total: number }> {
    const skip = (page - 1) * limit;

    if (isDatabaseConnected()) {
      try {
        const client = getPrismaClient();
        const where: Prisma.FindingWhereInput = {
          projectId,
          ...(filters?.severity ? { severity: filters.severity } : {}),
          ...(filters?.status ? { status: filters.status } : {}),
        };

        const [findings, total] = await Promise.all([
          client.finding.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
          }),
          client.finding.count({ where }),
        ]);
        return { findings, total };
      } catch {
        // Fallback
      }
    }

    let filtered = Array.from(memoryDb.findings.values()).filter(
      (f) => f.projectId === projectId
    );

    if (filters?.severity) {
      filtered = filtered.filter((f) => f.severity === filters.severity);
    }
    if (filters?.status) {
      filtered = filtered.filter((f) => f.status === filters.status);
    }

    filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return {
      findings: filtered.slice(skip, skip + limit),
      total: filtered.length,
    };
  }

  async update(id: string, data: Partial<Finding>): Promise<Finding | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().finding.update({
          where: { id },
          data: {
            ...(data as Prisma.FindingUncheckedUpdateInput),
            updatedAt: new Date(),
          },
        });
      } catch {
        // Fallback
      }
    }

    const existing = memoryDb.findings.get(id);
    if (!existing) return null;

    const updated: Finding = {
      ...existing,
      ...data,
      updatedAt: new Date(),
    };
    memoryDb.findings.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    if (isDatabaseConnected()) {
      try {
        await getPrismaClient().finding.delete({
          where: { id },
        });
        return true;
      } catch {
        // Fallback
      }
    }
    return memoryDb.findings.delete(id);
  }
}

export const findingRepository = new FindingRepository();
