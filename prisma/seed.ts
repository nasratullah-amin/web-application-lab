import { PrismaClient, Role, UserStatus } from '@prisma/client';
import { hash } from '@node-rs/argon2';
import { DEFAULT_SECURITY_TESTS } from '../src/security/default-tests';
import { fileURLToPath } from 'url';

export async function seed() {
  const databaseUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/web_appsec_lab?schema=public';
  process.env.DATABASE_URL = databaseUrl;

  const prisma = new PrismaClient({
    datasources: {
      db: { url: databaseUrl },
    },
  });

  try {
    console.log('[Seed] Checking database connection...');
    await prisma.$queryRawUnsafe('SELECT 1');
  } catch (err) {
    console.warn('[Seed] Database not reachable. Skipping database seed (in-memory fallback will be active).');
    await prisma.$disconnect();
    return;
  }

  console.log('[Seed] Starting database seed...');

  // Seed standard security tests
  for (const test of DEFAULT_SECURITY_TESTS) {
    await prisma.securityTest.upsert({
      where: { id: test.id },
      update: {
        name: test.name,
        description: test.description,
        category: test.category,
        wstgId: test.wstgId,
        defaultSeverity: test.defaultSeverity,
        executionPolicy: test.executionPolicy,
        safeMetadata: test.safeMetadata,
        enabled: test.enabled,
      },
      create: test,
    });
  }
  console.log(`[Seed] Successfully synced ${DEFAULT_SECURITY_TESTS.length} security tests.`);

  // Seed standard default users
  const adminPasswordHash = await hash('AdminSecurePass123!');
  const researcherPasswordHash = await hash('ResearcherPass123!');
  const userPasswordHash = await hash('AnalystPass123!');

  const admin = await prisma.user.upsert({
    where: { email: 'admin@lab.internal' },
    update: {
      displayName: 'System Security Administrator',
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
    },
    create: {
      email: 'admin@lab.internal',
      passwordHash: adminPasswordHash,
      displayName: 'System Security Administrator',
      role: Role.ADMIN,
      status: UserStatus.ACTIVE,
    },
  });

  const researcher = await prisma.user.upsert({
    where: { email: 'researcher@lab.internal' },
    update: {
      displayName: 'Lead Security Researcher',
      role: Role.RESEARCHER,
      status: UserStatus.ACTIVE,
    },
    create: {
      email: 'researcher@lab.internal',
      passwordHash: researcherPasswordHash,
      displayName: 'Lead Security Researcher',
      role: Role.RESEARCHER,
      status: UserStatus.ACTIVE,
    },
  });

  const analyst = await prisma.user.upsert({
    where: { email: 'analyst@lab.internal' },
    update: {
      displayName: 'Security Analyst',
      role: Role.USER,
      status: UserStatus.ACTIVE,
    },
    create: {
      email: 'analyst@lab.internal',
      passwordHash: userPasswordHash,
      displayName: 'Security Analyst',
      role: Role.USER,
      status: UserStatus.ACTIVE,
    },
  });

  console.log(`[Seed] Synced default users: ${admin.email} (ADMIN), ${researcher.email} (RESEARCHER), ${analyst.email} (USER).`);
  console.log('[Seed] Database seed completed successfully.');
  await prisma.$disconnect();
}

// Only execute when run directly from CLI (safe across ESM, tsx, and CJS environments)
function checkIsDirectCliRun(): boolean {
  if (typeof process === 'undefined' || !process.argv || !process.argv[1]) {
    return false;
  }
  const scriptArg = process.argv[1];
  if (scriptArg.endsWith('seed.ts') || scriptArg.endsWith('seed.js')) {
    return true;
  }
  try {
    if (typeof import.meta !== 'undefined' && import.meta && import.meta.url) {
      return scriptArg === fileURLToPath(import.meta.url);
    }
  } catch {
    // ignore
  }
  return false;
}

if (checkIsDirectCliRun()) {
  seed()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('[Seed Error]:', error);
      process.exit(1);
    });
}
