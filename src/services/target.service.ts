import { Target, AuthorizationStatus, TargetEnvironment, AuditOutcome } from '@prisma/client';
import { targetRepository } from '../repositories/target.repository';
import { projectService } from './project.service';
import { auditRepository } from '../repositories/audit.repository';
import { AuthenticatedUser, PaginatedResult } from '../types';

export class TargetService {
  async createTarget(
    user: AuthenticatedUser,
    projectId: string,
    data: {
      name: string;
      url: string;
      environment?: TargetEnvironment;
      authorizedScope?: string;
      notes?: string;
    }
  ): Promise<Target> {
    // IDOR / Project verification
    const project = await projectService.getProject(user, projectId);

    const target = await targetRepository.create({
      projectId: project.id,
      name: data.name,
      url: data.url,
      environment: data.environment,
      authorizationStatus: AuthorizationStatus.PENDING, // Default: Explicit authorization required!
      authorizedScope: data.authorizedScope,
      notes: data.notes,
    });

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'target:create',
      resourceType: 'Target',
      resourceId: target.id,
      outcome: AuditOutcome.SUCCESS,
      metadata: {
        projectId: project.id,
        targetUrl: target.url,
        authorizationStatus: target.authorizationStatus,
      },
    });

    return target;
  }

  async getTarget(user: AuthenticatedUser, targetId: string): Promise<Target> {
    const target = await targetRepository.findById(targetId);
    if (!target) {
      throw new Error('TARGET_NOT_FOUND');
    }

    // Check project authorization
    await projectService.getProject(user, target.projectId);
    return target;
  }

  async listTargets(
    user: AuthenticatedUser,
    projectId: string,
    page = 1,
    limit = 25
  ): Promise<PaginatedResult<Target>> {
    // Verify project access
    await projectService.getProject(user, projectId);

    const result = await targetRepository.listByProject(projectId, page, limit);

    return {
      data: result.targets,
      pagination: {
        total: result.total,
        page,
        limit,
        totalPages: Math.ceil(result.total / limit) || 1,
      },
    };
  }

  async updateAuthorization(
    user: AuthenticatedUser,
    targetId: string,
    data: {
      authorizationStatus: AuthorizationStatus;
      authorizedScope?: string;
      notes?: string;
    }
  ): Promise<Target> {
    const target = await this.getTarget(user, targetId);

    const updated = await targetRepository.update(target.id, {
      authorizationStatus: data.authorizationStatus,
      ...(data.authorizedScope !== undefined ? { authorizedScope: data.authorizedScope } : {}),
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
    });

    if (!updated) throw new Error('TARGET_NOT_FOUND');

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'target:authorization_status_changed',
      resourceType: 'Target',
      resourceId: updated.id,
      outcome: AuditOutcome.SUCCESS,
      metadata: {
        oldStatus: target.authorizationStatus,
        newStatus: data.authorizationStatus,
        authorizedScope: data.authorizedScope,
      },
    });

    return updated;
  }

  async updateTarget(
    user: AuthenticatedUser,
    targetId: string,
    data: {
      name?: string;
      url?: string;
      environment?: TargetEnvironment;
      authorizedScope?: string;
      notes?: string;
    }
  ): Promise<Target> {
    const target = await this.getTarget(user, targetId);

    const updated = await targetRepository.update(target.id, data);
    if (!updated) throw new Error('TARGET_NOT_FOUND');

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'target:update',
      resourceType: 'Target',
      resourceId: updated.id,
      outcome: AuditOutcome.SUCCESS,
      metadata: {
        fields: Object.keys(data),
      },
    });

    return updated;
  }

  async deleteTarget(user: AuthenticatedUser, targetId: string): Promise<void> {
    const target = await this.getTarget(user, targetId);

    await targetRepository.delete(target.id);

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'target:delete',
      resourceType: 'Target',
      resourceId: targetId,
      outcome: AuditOutcome.SUCCESS,
    });
  }
}

export const targetService = new TargetService();
