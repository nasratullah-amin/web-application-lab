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

    console.warn(`[Database Notice] PostgreSQL connection unavailable (${message}). Running in in-memory store mode.`);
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
