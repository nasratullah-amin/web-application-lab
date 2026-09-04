import { AuditLog } from '@prisma/client';
import { auditRepository } from '../repositories/audit.repository';
import { AuthenticatedUser, PaginatedResult } from '../types';

export class AuditService {
  async listLogs(
    user: AuthenticatedUser,
    page = 1,
    limit = 25
  ): Promise<PaginatedResult<AuditLog>> {
    if (user.role !== 'ADMIN' && !user.permissions.includes('audit:read')) {
      throw new Error('FORBIDDEN_RESOURCE');
    }

    const result = await auditRepository.list(page, limit);

    return {
      data: result.logs,
      pagination: {
        total: result.total,
        page,
        limit,
        totalPages: Math.ceil(result.total / limit) || 1,
      },
    };
  }
}

export const auditService = new AuditService();
