import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';
import { seed } from '../../prisma/seed';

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

async function initializeSchemaAndSeed(client: PrismaClient): Promise<void> {
  try {
    // Check if tables exist
    let tablesExist = false;
    try {
      await client.$queryRawUnsafe('SELECT 1 FROM "User" LIMIT 1');
      tablesExist = true;
    } catch {
      tablesExist = false;
    }

    if (!tablesExist) {
      console.log('[Database] Tables not detected. Executing initial schema migration...');
      const migrationFile = path.join(process.cwd(), 'prisma/migrations/20260902000000_init/migration.sql');
      if (fs.existsSync(migrationFile)) {
        const sql = fs.readFileSync(migrationFile, 'utf-8');
        await client.$executeRawUnsafe(sql);
        console.log('[Database] Schema migration executed successfully.');
      }
    }

    // Ensure standard security tests and seed users exist in PostgreSQL
    await seed();
  } catch (err) {
    console.warn('[Database Notice] Auto-migration/seed deferred:', err instanceof Error ? err.message : err);
  }
}

export async function checkDatabaseConnection(): Promise<{ connected: boolean; latencyMs?: number; error?: string }> {
  const start = Date.now();
  try {
    const client = getPrismaClient();
    const queryPromise = client.$queryRawUnsafe('SELECT 1');
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Connection timeout to PostgreSQL')), 2500)
    );
    await Promise.race([queryPromise, timeoutPromise]);
    isConnected = true;
    console.log('[Database] PostgreSQL connection established successfully.');

    // Asynchronously or sequentially ensure tables and seeds exist
    await initializeSchemaAndSeed(client);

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
