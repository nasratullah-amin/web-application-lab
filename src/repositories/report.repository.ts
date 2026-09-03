import { SecurityReport, ReportFormat } from '@prisma/client';
import { getPrismaClient, isDatabaseConnected } from '../database/prisma';
import { memoryDb } from './store';
import crypto from 'crypto';

export class ReportRepository {
  async create(data: {
    projectId: string;
    title: string;
    summary: string;
    findingsSummary: any;
    methodology: string;
    format?: ReportFormat;
    createdById: string;
  }): Promise<SecurityReport> {
    const id = crypto.randomUUID();
    const report: SecurityReport = {
      id,
      projectId: data.projectId,
      title: data.title.trim(),
      summary: data.summary.trim(),
      findingsSummary: data.findingsSummary,
      methodology: data.methodology.trim(),
      format: data.format || ReportFormat.MARKDOWN,
      createdById: data.createdById,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().securityReport.create({
          data,
        });
      } catch {
        // Fallback
      }
    }

    memoryDb.reports.set(report.id, report);
    return report;
  }

  async findById(id: string): Promise<SecurityReport | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().securityReport.findUnique({
          where: { id },
        });
      } catch {
        // Fallback
      }
    }
    return memoryDb.reports.get(id) || null;
  }

  async listByProject(
    projectId: string,
    page = 1,
    limit = 25
  ): Promise<{ reports: SecurityReport[]; total: number }> {
    const skip = (page - 1) * limit;

    if (isDatabaseConnected()) {
      try {
        const client = getPrismaClient();
        const [reports, total] = await Promise.all([
          client.securityReport.findMany({
            where: { projectId },
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
          }),
          client.securityReport.count({ where: { projectId } }),
        ]);
        return { reports, total };
      } catch {
        // Fallback
      }
    }

    const filtered = Array.from(memoryDb.reports.values())
      .filter((r) => r.projectId === projectId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return {
      reports: filtered.slice(skip, skip + limit),
      total: filtered.length,
    };
  }

  async delete(id: string): Promise<boolean> {
    if (isDatabaseConnected()) {
      try {
        await getPrismaClient().securityReport.delete({
          where: { id },
        });
        return true;
      } catch {
        // Fallback
      }
    }
    return memoryDb.reports.delete(id);
  }
}

export const reportRepository = new ReportRepository();
