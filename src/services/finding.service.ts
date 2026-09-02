import { Finding, FindingStatus, SeverityLevel, AuditOutcome } from '@prisma/client';
import { findingRepository } from '../repositories/finding.repository';
import { projectService } from './project.service';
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
}

export const findingService = new FindingService();
