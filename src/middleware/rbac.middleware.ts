import { Request, Response, NextFunction } from 'express';
import { Role, Permission } from '../types';
import { auditRepository } from '../repositories/audit.repository';
import { AuditOutcome } from '@prisma/client';

export function requireRole(...allowedRoles: Role[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Authentication required for role verification.',
        },
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      await auditRepository.log({
        actorId: req.user.id,
        actorEmail: req.user.email,
        actorRole: req.user.role,
        action: 'rbac:role_denied',
        resourceType: 'Endpoint',
        resourceId: req.originalUrl,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'] as string,
        outcome: AuditOutcome.DENIED,
        metadata: {
          userRole: req.user.role,
          requiredRoles: allowedRoles,
        },
      });

      res.status(403).json({
        error: {
          code: 'FORBIDDEN_ROLE',
          message: `Operation requires one of the following roles: ${allowedRoles.join(', ')}. Your role is ${req.user.role}.`,
        },
      });
      return;
    }

    next();
  };
}

export function requirePermission(permission: Permission) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Authentication required for permission verification.',
        },
      });
      return;
    }

    if (!req.user.permissions.includes(permission)) {
      await auditRepository.log({
        actorId: req.user.id,
        actorEmail: req.user.email,
        actorRole: req.user.role,
        action: 'rbac:permission_denied',
        resourceType: 'Endpoint',
        resourceId: req.originalUrl,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'] as string,
        outcome: AuditOutcome.DENIED,
        metadata: {
          userRole: req.user.role,
          requiredPermission: permission,
        },
      });

      res.status(403).json({
        error: {
          code: 'FORBIDDEN_PERMISSION',
          message: `You lack the required permission: "${permission}".`,
        },
      });
      return;
    }

    next();
  };
}
