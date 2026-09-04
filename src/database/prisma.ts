import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';

let prismaInstance: PrismaClient | null = null;
let isConnected = false;

const noOp = {
  findMany: async () => [],
  findFirst: async () => null,
  findUnique: async () => null,
  create: async (d: any) => d?.data ?? {},
  update: async (d: any) => d?.data ?? {},
  delete: async () => ({}),
  updateMany: async () => ({ count: 0 }),
  deleteMany: async () => ({ count: 0 }),
  count: async () => 0,
  upsert: async (d: any) => d?.create ?? {},
  $queryRawUnsafe: async () => [],
  $queryRaw: async () => [],
  $executeRawUnsafe: async () => 0,
  $executeRaw: async () => 0,
  $connect: async () => {},
  $disconnect: async () => {},
};

export function getPrismaClient(): PrismaClient {
  if (!prismaInstance) {
    try {
      prismaInstance = new PrismaClient({
        datasources: {
          db: {
            url: env.DATABASE_URL,
          },
        },
        log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
      });
    } catch {
      console.warn('[AI Studio] Database not connected — using mock');
      prismaInstance = new Proxy({}, {
        get: () => new Proxy({}, { get: () => noOp }),
      }) as any;
    }
  }
  return prismaInstance!;
}

export async function checkDatabaseConnection(): Promise<{ connected: boolean; latencyMs?: number; error?: string }> {
  const start = Date.now();
  try {
    const client = getPrismaClient();
    const queryPromise = client.$queryRawUnsafe('SELECT 1');
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Connection timeout to PostgreSQL')), 1000)
    );
    await Promise.race([queryPromise, timeoutPromise]);
    isConnected = true;
    console.log('[Database] PostgreSQL connection established successfully.');

    return { connected: true, latencyMs: Date.now() - start };
  } catch (err) {
    isConnected = false;
    const message = err instanceof Error ? err.message : 'Unknown database error';

    console.warn(`[Database Notice] PostgreSQL connection unavailable (${message}). Running in in-memory store mode.`);
    if (env.REQUIRE_POSTGRES) {
      throw new Error(`[Database Error] REQUIRE_POSTGRES is set but PostgreSQL connection failed: ${message}`);
    }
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
