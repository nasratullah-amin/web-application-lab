import {
  User,
  Session,
  Project,
  Target,
  SecurityTest,
  TestRun,
  Finding,
  SecurityReport,
  AuditLog,
  FileAsset,
  Role,
  UserStatus,
  SeverityLevel,
  ProjectStatus,
  TargetEnvironment,
  AuthorizationStatus,
} from '@prisma/client';
import { hashSync } from '@node-rs/argon2';
import { DEFAULT_SECURITY_TESTS } from '../security/default-tests';

export interface InMemoryDbState {
  users: Map<string, User>;
  sessions: Map<string, Session>;
  projects: Map<string, Project>;
  targets: Map<string, Target>;
  securityTests: Map<string, SecurityTest>;
  testRuns: Map<string, TestRun>;
  findings: Map<string, Finding>;
  reports: Map<string, SecurityReport>;
  auditLogs: AuditLog[];
  fileAssets: Map<string, FileAsset>;
}

export const memoryDb: InMemoryDbState = {
  users: new Map(),
  sessions: new Map(),
  projects: new Map(),
  targets: new Map(),
  securityTests: new Map(),
  testRuns: new Map(),
  findings: new Map(),
  reports: new Map(),
  auditLogs: [],
  fileAssets: new Map(),
};

export function seedInMemoryDb(): void {
  // Clear existing
  memoryDb.users.clear();
  memoryDb.sessions.clear();
  memoryDb.projects.clear();
  memoryDb.targets.clear();
  memoryDb.securityTests.clear();
  memoryDb.testRuns.clear();
  memoryDb.findings.clear();
  memoryDb.reports.clear();
  memoryDb.auditLogs = [];
  memoryDb.fileAssets.clear();

  // Populate Security Tests
  for (const test of DEFAULT_SECURITY_TESTS) {
    memoryDb.securityTests.set(test.id, {
      ...test,
      safeMetadata: test.safeMetadata as any,
    });
  }

  // Populate Default Users
  const adminId = 'u-admin-0000-0000-000000000001';
  const researcherId = 'u-researcher-0000-0000-000000000002';
  const analystId = 'u-analyst-0000-0000-000000000003';

  const adminHash = hashSync('AdminSecurePass123!');
  const researcherHash = hashSync('ResearcherPass123!');
  const analystHash = hashSync('AnalystPass123!');

  memoryDb.users.set(adminId, {
    id: adminId,
    email: 'admin@lab.internal',
    passwordHash: adminHash,
    displayName: 'System Security Administrator',
    role: Role.ADMIN,
    status: UserStatus.ACTIVE,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  memoryDb.users.set(researcherId, {
    id: researcherId,
    email: 'researcher@lab.internal',
    passwordHash: researcherHash,
    displayName: 'Lead Security Researcher',
    role: Role.RESEARCHER,
    status: UserStatus.ACTIVE,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  memoryDb.users.set(analystId, {
    id: analystId,
    email: 'analyst@lab.internal',
    passwordHash: analystHash,
    displayName: 'Security Analyst',
    role: Role.USER,
    status: UserStatus.ACTIVE,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Populate Demo Project and Target
  const demoProjectId = 'p-demo-0000-0000-000000000001';
  memoryDb.projects.set(demoProjectId, {
    id: demoProjectId,
    ownerId: adminId,
    name: 'Enterprise Security Assessment',
    description: 'Automated vulnerability baseline testing and compliance verification lab.',
    status: ProjectStatus.ACTIVE,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const demoTargetId = 't-demo-0000-0000-000000000001';
  memoryDb.targets.set(demoTargetId, {
    id: demoTargetId,
    projectId: demoProjectId,
    name: 'HTTPBin Verification Endpoint',
    url: 'https://httpbin.org',
    environment: TargetEnvironment.LAB,
    authorizationStatus: AuthorizationStatus.AUTHORIZED,
    authorizedScope: 'https://httpbin.org/*',
    notes: 'Safe public test endpoint for header and CORS validation',
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

// Auto-seed in-memory store once on startup
seedInMemoryDb();
