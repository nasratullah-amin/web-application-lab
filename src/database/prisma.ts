import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';

let prismaInstance: PrismaClient | null = null;
let isConnected = false;

export function getPrismaClient(): PrismaClient {
  if (!prismaInstance) {
    prismaInstance = new PrismaClient({
      datasources: {
        db: {
          url: env.DATABASE_URL,
        },
      },
      log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
  return prismaInstance;
}

export async function checkDatabaseConnection(): Promise<{ connected: boolean; latencyMs?: number; error?: string }> {
  const start = Date.now();
  try {
    const client = getPrismaClient();
    await client.$queryRawUnsafe('SELECT 1');
    isConnected = true;
    console.log('[Database] PostgreSQL connection established successfully.');
    return { connected: true, latencyMs: Date.now() - start };
  } catch (err) {
    isConnected = false;
    const message = err instanceof Error ? err.message : 'Unknown database error';

    // In production or when explicitly configured, silent in-memory fallback is strictly forbidden
    const disallowFallback = env.NODE_ENV === 'production' || env.REQUIRE_POSTGRES || !env.ALLOW_IN_MEMORY_DB;
    if (disallowFallback) {
      const errorMsg = `[Database Error] PostgreSQL connection failed (${message}). Silent fallback to in-memory store is prohibited in ${env.NODE_ENV} mode to prevent data loss.`;
      console.error(errorMsg);
      throw new Error(errorMsg);
    }

    console.warn(`[Database Notice] PostgreSQL is unavailable (${message}). Running in explicit ${env.NODE_ENV === 'test' ? 'TEST' : 'DEV'} in-memory store mode.`);
    return { connected: false, error: message };
  }
}

export const connectDatabase = checkDatabaseConnection;

export function isDatabaseConnected(): boolean {
  return isConnected;
}

export async function disconnectPrisma(): Promise<void> {
  if (prismaInstance) {
    await prismaInstance.$disconnect();
    prismaInstance = null;
    isConnected = false;
  }
}
