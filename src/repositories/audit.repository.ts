import { AuditLog, AuditOutcome } from '@prisma/client';
import { getPrismaClient, isDatabaseConnected } from '../database/prisma';
import { memoryDb } from './store';
import crypto from 'crypto';

export interface AuditLogCreateData {
  actorId?: string;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  ipAddress?: string;
  userAgent?: string;
  outcome: AuditOutcome;
  metadata?: Record<string, any>;
}

export class AuditRepository {
  async log(data: AuditLogCreateData): Promise<AuditLog> {
    const id = crypto.randomUUID();
    // Sanitize metadata to guarantee no secrets/passwords/cookies/tokens are ever stored
    const sanitizedMetadata = this.sanitizeMetadata(data.metadata);

    const entry: AuditLog = {
      id,
      actorId: data.actorId || null,
      actorEmail: data.actorEmail || null,
      actorRole: data.actorRole || null,
      action: data.action,
      resourceType: data.resourceType,
      resourceId: data.resourceId || null,
      ipAddress: data.ipAddress || null,
      userAgent: data.userAgent || null,
      outcome: data.outcome,
      metadata: sanitizedMetadata as any,
      timestamp: new Date(),
    };

    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().auditLog.create({
          data: {
            actorId: entry.actorId,
            actorEmail: entry.actorEmail,
            actorRole: entry.actorRole,
            action: entry.action,
            resourceType: entry.resourceType,
            resourceId: entry.resourceId,
            ipAddress: entry.ipAddress,
            userAgent: entry.userAgent,
            outcome: entry.outcome,
            metadata: sanitizedMetadata as any,
          },
        });
      } catch {
        // Fallback
      }
    }

    memoryDb.auditLogs.unshift(entry);
    return entry;
  }

  async list(page = 1, limit = 25): Promise<{ logs: AuditLog[]; total: number }> {
    const skip = (page - 1) * limit;

    if (isDatabaseConnected()) {
      try {
        const client = getPrismaClient();
        const [logs, total] = await Promise.all([
          client.auditLog.findMany({
            skip,
            take: limit,
            orderBy: { timestamp: 'desc' },
          }),
          client.auditLog.count(),
        ]);
        return { logs, total };
      } catch {
        // Fallback
      }
    }

    return {
      logs: memoryDb.auditLogs.slice(skip, skip + limit),
      total: memoryDb.auditLogs.length,
    };
  }

  private sanitizeMetadata(meta?: Record<string, any>): Record<string, any> | undefined {
    if (!meta) return undefined;
    const sensitiveKeys = [
      'password',
      'passwordhash',
      'secret',
      'token',
      'session',
      'authorization',
      'cookie',
      'key',
    ];
    const sanitized: Record<string, any> = {};

    for (const [key, val] of Object.entries(meta)) {
      const lower = key.toLowerCase();
      if (sensitiveKeys.some((s) => lower.includes(s))) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof val === 'object' && val !== null) {
        sanitized[key] = this.sanitizeMetadata(val);
      } else {
        sanitized[key] = val;
      }
    }
    return sanitized;
  }
}

export const auditRepository = new AuditRepository();
