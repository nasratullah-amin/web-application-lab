import { SecurityTest, SeverityLevel } from '@prisma/client';
import { getPrismaClient, isDatabaseConnected } from '../database/prisma';
import { memoryDb } from './store';

export class SecurityTestRepository {
  async listAll(category?: string): Promise<SecurityTest[]> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().securityTest.findMany({
          where: category ? { category, enabled: true } : { enabled: true },
          orderBy: { id: 'asc' },
        });
      } catch {
        // Fallback
      }
    }

    let tests = Array.from(memoryDb.securityTests.values()).filter((t) => t.enabled);
    if (category) {
      tests = tests.filter((t) => t.category.toLowerCase() === category.toLowerCase());
    }
    return tests.sort((a, b) => a.id.localeCompare(b.id));
  }

  async findById(id: string): Promise<SecurityTest | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().securityTest.findUnique({
          where: { id },
        });
      } catch {
        // Fallback
      }
    }
    return memoryDb.securityTests.get(id) || null;
  }

  async findByWstgId(wstgId: string): Promise<SecurityTest | null> {
    if (isDatabaseConnected()) {
      try {
        return await getPrismaClient().securityTest.findFirst({
          where: { wstgId },
        });
      } catch {
        // Fallback
      }
    }
    for (const test of memoryDb.securityTests.values()) {
      if (test.wstgId === wstgId) return test;
    }
    return null;
  }
}

export const securityTestRepository = new SecurityTestRepository();
