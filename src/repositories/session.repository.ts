import { Session, User } from '@prisma/client';
import { getPrismaClient, isDatabaseConnected } from '../database/prisma';
import { memoryDb } from './store';

export type SessionWithUser = Session & { user: User };

export class SessionRepository {
  async create(data: {
    id: string;
    userId: string;
    expiresAt: Date;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<Session> {
    const session: Session = {
      id: data.id,
      userId: data.userId,
      expiresAt: data.expiresAt,
      createdAt: new Date(),
      lastActivityAt: new Date(),
      revoked: false,
      ipAddress: data.ipAddress || null,
      userAgent: data.userAgent || null,
    };

    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().session.create({
          data,
        });
      } catch {
        // Fallback
      }
    }

    memoryDb.sessions.set(session.id, session);
    return session;
  }

  async findById(id: string): Promise<SessionWithUser | null> {
    if (isDatabaseConnected()) {
      try {
        const found = await getPrismaClient().session.findUnique({
          where: { id },
          include: { user: true },
        });
        if (found) return found;
      } catch {
        // Fallback
      }
    }

    const session = memoryDb.sessions.get(id);
    if (!session) return null;

    const user = memoryDb.users.get(session.userId);
    if (!user) return null;

    return {
      ...session,
      user,
    };
  }

  async updateActivity(id: string): Promise<void> {
    const now = new Date();
    if (isDatabaseConnected()) {
      try {
        await getPrismaClient().session.update({
          where: { id },
          data: { lastActivityAt: now },
        });
        return;
      } catch {
        // Fallback
      }
    }

    const session = memoryDb.sessions.get(id);
    if (session) {
      session.lastActivityAt = now;
    }
  }

  async revoke(id: string): Promise<void> {
    if (isDatabaseConnected()) {
      try {
        await getPrismaClient().session.update({
          where: { id },
          data: { revoked: true },
        });
        return;
      } catch {
        // Fallback
      }
    }

    const session = memoryDb.sessions.get(id);
    if (session) {
      session.revoked = true;
    }
  }

  async revokeAllForUser(userId: string): Promise<void> {
    if (isDatabaseConnected()) {
      try {
        await getPrismaClient().session.updateMany({
          where: { userId },
          data: { revoked: true },
        });
        return;
      } catch {
        // Fallback
      }
    }

    for (const session of memoryDb.sessions.values()) {
      if (session.userId === userId) {
        session.revoked = true;
      }
    }
  }
}

export const sessionRepository = new SessionRepository();
