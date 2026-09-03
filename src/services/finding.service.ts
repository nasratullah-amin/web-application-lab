import { Finding, FindingStatus, SeverityLevel, ConfidenceLevel, AuditOutcome } from '@prisma/client';
import { findingRepository } from '../repositories/finding.repository';
import { projectService } from './project.service';
import { targetService } from './target.service';
import { auditRepository } from '../repositories/audit.repository';
import { AuthenticatedUser, PaginatedResult } from '../types';

export class FindingService {
  async getFinding(user: AuthenticatedUser, findingId: string): Promise<Finding> {
    const finding = await findingRepository.findById(findingId);
    if (!finding) {
      throw new Error('FINDING_NOT_FOUND');
    }

    // Verify project access
    await projectService.getProject(user, finding.projectId);
    return finding;
  }

  async listFindings(
    user: AuthenticatedUser,
    projectId: string,
    filters?: { severity?: SeverityLevel; status?: FindingStatus },
    page = 1,
    limit = 25
  ): Promise<PaginatedResult<Finding>> {
    // Verify project access
    await projectService.getProject(user, projectId);

    const result = await findingRepository.listByProject(projectId, filters, page, limit);

    return {
      data: result.findings,
      pagination: {
        total: result.total,
        page,
        limit,
        totalPages: Math.ceil(result.total / limit) || 1,
      },
    };
  }

  async updateFindingStatus(
    user: AuthenticatedUser,
    findingId: string,
    status: FindingStatus
  ): Promise<Finding> {
    const finding = await this.getFinding(user, findingId);

    const updated = await findingRepository.update(finding.id, { status });
    if (!updated) throw new Error('FINDING_NOT_FOUND');

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'finding:status_updated',
      resourceType: 'Finding',
      resourceId: updated.id,
      outcome: AuditOutcome.SUCCESS,
      metadata: {
        oldStatus: finding.status,
        newStatus: status,
      },
    });

    return updated;
  }

  async createFinding(
    user: AuthenticatedUser,
    projectId: string,
    data: {
      targetId: string;
      title: string;
      description: string;
      severity: SeverityLevel;
      confidence?: ConfidenceLevel;
      cvssScore?: number;
      wstgId?: string;
      affectedUrl?: string;
      remediation?: string;
      references?: string;
      status?: FindingStatus;
      evidence?: any;
    }
  ): Promise<Finding> {
    await projectService.getProject(user, projectId);
    const target = await targetService.getTarget(user, data.targetId);
    if (target.projectId !== projectId) {
      throw new Error('TARGET_NOT_FOUND');
    }

    const finding = await findingRepository.create({
      projectId,
      targetId: target.id,
      title: data.title,
      description: data.description,
      severity: data.severity,
      confidence: data.confidence,
      cvssScore: data.cvssScore,
      wstgId: data.wstgId,
      affectedUrl: data.affectedUrl,
      remediation: data.remediation,
      references: data.references,
      status: data.status,
      evidence: data.evidence,
      createdById: user.id,
    });

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'finding:create',
      resourceType: 'Finding',
      resourceId: finding.id,
      outcome: AuditOutcome.SUCCESS,
      metadata: {
        projectId,
        targetId: target.id,
        severity: finding.severity,
        title: finding.title,
      },
    });

    return finding;
  }

  async updateFinding(
    user: AuthenticatedUser,
    findingId: string,
    data: Partial<Finding>
  ): Promise<Finding> {
    const finding = await this.getFinding(user, findingId);

    const updated = await findingRepository.update(finding.id, data);
    if (!updated) throw new Error('FINDING_NOT_FOUND');

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'finding:update',
      resourceType: 'Finding',
      resourceId: updated.id,
      outcome: AuditOutcome.SUCCESS,
      metadata: {
        fields: Object.keys(data),
      },
    });

    return updated;
  }

  async deleteFinding(user: AuthenticatedUser, findingId: string): Promise<void> {
    const finding = await this.getFinding(user, findingId);

    await findingRepository.delete(finding.id);

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'finding:delete',
      resourceType: 'Finding',
      resourceId: finding.id,
      outcome: AuditOutcome.SUCCESS,
      metadata: {
        projectId: finding.projectId,
        title: finding.title,
      },
    });
  }
}

export const findingService = new FindingService();
