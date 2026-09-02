import { User, Prisma } from '@prisma/client';
import { getPrismaClient, isDatabaseConnected } from '../database/prisma';
import { memoryDb } from './store';
import crypto from 'crypto';

export class UserRepository {
  async findByEmail(email: string): Promise<User | null> {
    const normalized = email.trim().toLowerCase();
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().user.findUnique({
          where: { email: normalized },
        });
      } catch {
        // Fallback to memoryDb if db transient error
      }
    }
    for (const user of memoryDb.users.values()) {
      if (user.email.toLowerCase() === normalized) {
        return user;
      }
    }
    return null;
  }

  async findById(id: string): Promise<User | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().user.findUnique({
          where: { id },
        });
      } catch {
        // Fallback
      }
    }
    return memoryDb.users.get(id) || null;
  }

  async create(data: Prisma.UserCreateInput): Promise<User> {
    const id = crypto.randomUUID();
    const normalizedEmail = data.email.trim().toLowerCase();
    const newUser: User = {
      id,
      email: normalizedEmail,
      passwordHash: data.passwordHash,
      displayName: data.displayName,
      role: data.role || 'USER',
      status: data.status || 'ACTIVE',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().user.create({
          data: {
            ...data,
            email: normalizedEmail,
          },
        });
      } catch {
        // Fallback
      }
    }

    memoryDb.users.set(newUser.id, newUser);
    return newUser;
  }

  async update(id: string, data: Partial<User>): Promise<User | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().user.update({
          where: { id },
          data: {
            ...data,
            updatedAt: new Date(),
          },
        });
      } catch {
        // Fallback
      }
    }

    const existing = memoryDb.users.get(id);
    if (!existing) return null;

    const updated: User = {
      ...existing,
      ...data,
      updatedAt: new Date(),
    };
    memoryDb.users.set(id, updated);
    return updated;
  }

  async list(page = 1, limit = 25): Promise<{ users: User[]; total: number }> {
    const skip = (page - 1) * limit;
    if (isDatabaseConnected()) {
      try {
        const client = getPrismaClient();
        const [users, total] = await Promise.all([
          client.user.findMany({
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
          }),
          client.user.count(),
        ]);
        return { users, total };
      } catch {
        // Fallback
      }
    }

    const all = Array.from(memoryDb.users.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
    return {
      users: all.slice(skip, skip + limit),
      total: all.length,
    };
  }
}

export const userRepository = new UserRepository();
