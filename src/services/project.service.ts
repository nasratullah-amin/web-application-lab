import { Project, AuditOutcome } from '@prisma/client';
import { projectRepository } from '../repositories/project.repository';
import { auditRepository } from '../repositories/audit.repository';
import { AuthenticatedUser, PaginatedResult } from '../types';

export class ProjectService {
  async createProject(
    user: AuthenticatedUser,
    data: { name: string; description?: string }
  ): Promise<Project> {
    const project = await projectRepository.create({
      name: data.name,
      description: data.description,
      ownerId: user.id,
    });

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'project:create',
      resourceType: 'Project',
      resourceId: project.id,
      outcome: AuditOutcome.SUCCESS,
      metadata: { name: project.name },
    });

    return project;
  }

  async getProject(user: AuthenticatedUser, projectId: string): Promise<Project> {
    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new Error('PROJECT_NOT_FOUND');
    }

    // IDOR / BOLA Check
    if (user.role !== 'ADMIN' && project.ownerId !== user.id) {
      await auditRepository.log({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'project:read:idor_attempt',
        resourceType: 'Project',
        resourceId: projectId,
        outcome: AuditOutcome.DENIED,
      });
      throw new Error('FORBIDDEN_PROJECT_ACCESS');
    }

    return project;
  }

  async listProjects(
    user: AuthenticatedUser,
    page = 1,
    limit = 25
  ): Promise<PaginatedResult<Project>> {
    let result: { projects: Project[]; total: number };

    if (user.role === 'ADMIN') {
      result = await projectRepository.listAll(page, limit);
    } else {
      result = await projectRepository.listByOwner(user.id, page, limit);
    }

    return {
      data: result.projects,
      pagination: {
        total: result.total,
        page,
        limit,
        totalPages: Math.ceil(result.total / limit) || 1,
      },
    };
  }

  async updateProject(
    user: AuthenticatedUser,
    projectId: string,
    data: { name?: string; description?: string; status?: any }
  ): Promise<Project> {
    // IDOR check
    const existing = await this.getProject(user, projectId);

    const updated = await projectRepository.update(existing.id, data);
    if (!updated) throw new Error('PROJECT_NOT_FOUND');

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'project:update',
      resourceType: 'Project',
      resourceId: updated.id,
      outcome: AuditOutcome.SUCCESS,
      metadata: data,
    });

    return updated;
  }

  async deleteProject(user: AuthenticatedUser, projectId: string): Promise<void> {
    // IDOR check
    const existing = await this.getProject(user, projectId);

    await projectRepository.delete(existing.id);

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'project:delete',
      resourceType: 'Project',
      resourceId: projectId,
      outcome: AuditOutcome.SUCCESS,
    });
  }
}

export const projectService = new ProjectService();
