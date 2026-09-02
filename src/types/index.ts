import { Role, UserStatus, TargetEnvironment, AuthorizationStatus, SeverityLevel, ConfidenceLevel, TestRunStatus, FindingStatus, ReportFormat, AuditOutcome } from '@prisma/client';

export {
  Role,
  UserStatus,
  TargetEnvironment,
  AuthorizationStatus,
  SeverityLevel,
  ConfidenceLevel,
  TestRunStatus,
  FindingStatus,
  ReportFormat,
  AuditOutcome,
};

export type Permission =
  | 'project:create'
  | 'project:read'
  | 'project:update'
  | 'project:delete'
  | 'target:create'
  | 'target:read'
  | 'target:update'
  | 'target:delete'
  | 'security_test:run'
  | 'finding:create'
  | 'finding:read'
  | 'finding:update'
  | 'finding:delete'
  | 'report:create'
  | 'report:read'
  | 'audit:read'
  | 'admin:manage';

export interface AuthenticatedUser {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  status: UserStatus;
  permissions: Permission[];
}

export interface SessionData {
  sessionId: string;
  userId: string;
  expiresAt: Date;
  ipAddress?: string;
  userAgent?: string;
}

export interface SecurityTestDefinition {
  id: string;
  name: string;
  description: string;
  category: string;
  wstgId: string;
  defaultSeverity: SeverityLevel;
  executionPolicy: 'SAFE_PASSIVE' | 'SAFE_ACTIVE_PROBE';
  safeMetadata?: {
    passive: boolean;
    safeForProduction: boolean;
    maxExecutionTimeMs: number;
    probesCount?: number;
  };
  enabled: boolean;
}

export interface SecurityEvidence {
  timestamp: string;
  probeType: string;
  request: {
    method: string;
    url: string;
    headers?: Record<string, string>;
  };
  response: {
    statusCode?: number;
    headers?: Record<string, string>;
    bodySnippet?: string;
  };
  details: string;
  indicators: string[];
}

export interface SecurityTestFindingDraft {
  title: string;
  description: string;
  severity: SeverityLevel;
  confidence: ConfidenceLevel;
  cvssScore?: number;
  wstgId: string;
  affectedUrl: string;
  evidence: SecurityEvidence;
  remediation: string;
  references: string;
}

export interface SecurityTestExecutionResult {
  testId: string;
  targetId: string;
  status: TestRunStatus;
  resultSummary: string;
  findings: SecurityTestFindingDraft[];
  errorDetails?: string;
  executionLog: {
    messages: string[];
    durationMs: number;
  };
}

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
