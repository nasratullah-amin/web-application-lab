export type UserRole = 'ADMIN' | 'RESEARCHER' | 'ANALYST';
export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';

export interface User {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  permissions?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export type ProjectStatus = 'ACTIVE' | 'ARCHIVED';

export interface Project {
  id: string;
  name: string;
  description?: string | null;
  ownerId?: string;
  status?: ProjectStatus;
  createdAt: string;
  updatedAt?: string;
  targets?: Target[];
  _count?: {
    targets?: number;
    testRuns?: number;
    findings?: number;
    reports?: number;
  };
}

export type TargetEnvironment = 'LAB' | 'DEVELOPMENT' | 'STAGING' | 'PRODUCTION';
export type AuthorizationStatus = 'PENDING' | 'AUTHORIZED' | 'REVOKED';

export interface Target {
  id: string;
  projectId: string;
  name: string;
  url: string;
  environment: TargetEnvironment;
  authorizationStatus: AuthorizationStatus;
  authorizedScope?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export type SeverityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFORMATIONAL' | 'INFO';
export type ExecutionPolicy = 'SAFE_PASSIVE' | 'SAFE_ACTIVE_PROBE';

export interface SecurityTest {
  id: string;
  name: string;
  category: string;
  wstgId: string;
  defaultSeverity: SeverityLevel;
  executionPolicy: ExecutionPolicy;
  description: string;
  enabled: boolean;
  safeMetadata?: {
    passive?: boolean;
    safeForProduction?: boolean;
    maxExecutionTimeMs?: number;
    probesCount?: number;
  };
}

export type TestRunStatus = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'BLOCKED';

export interface SecurityEvidence {
  timestamp: string;
  probeType: string;
  request?: {
    method: string;
    url: string;
    headers?: Record<string, string>;
  };
  response?: {
    statusCode?: number;
    headers?: Record<string, string>;
    bodySnippet?: string;
  };
  details: string;
  indicators: string[];
}

export interface TestRun {
  id: string;
  projectId: string;
  targetId: string;
  securityTestId: string;
  initiatedById: string;
  status: TestRunStatus;
  startedAt?: string;
  completedAt?: string | null;
  errorDetails?: string | null;
  executionLog?: {
    messages: string[];
    durationMs: number;
  } | null;
  findingsCount?: number;
  createdAt: string;
  target?: Target;
  securityTest?: SecurityTest;
}

export type ConfidenceLevel = 'CONFIRMED' | 'HIGH' | 'MEDIUM' | 'LOW';
export type FindingStatus = 'OPEN' | 'CONFIRMED' | 'IN_PROGRESS' | 'RESOLVED' | 'FALSE_POSITIVE';

export interface Finding {
  id: string;
  projectId: string;
  targetId: string;
  testRunId?: string;
  title: string;
  description: string;
  severity: SeverityLevel;
  confidence: ConfidenceLevel;
  cvssScore?: number | null;
  wstgId: string;
  affectedUrl: string;
  status: FindingStatus;
  evidence?: SecurityEvidence | Record<string, unknown> | null;
  remediation?: string | null;
  references?: string | null;
  createdAt: string;
  updatedAt?: string;
  target?: Target;
}

export type ReportFormat = 'MARKDOWN' | 'JSON' | 'HTML';

export interface SecurityReport {
  id: string;
  projectId: string;
  generatedById: string;
  title: string;
  methodology: string;
  format: ReportFormat;
  summary?: {
    totalFindings: number;
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    infoCount: number;
    generatedAt: string;
  } | Record<string, unknown>;
  findingsCount: number;
  content?: string;
  createdAt: string;
}

export type AuditOutcome = 'SUCCESS' | 'DENIED' | 'FAILED';

export interface AuditLog {
  id: string;
  actorId?: string | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  outcome: AuditOutcome;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown> | null;
  timestamp: string;
}

export interface FileAsset {
  id: string;
  projectId: string;
  uploadedById: string;
  originalFilename: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  sha256Hash: string;
  createdAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

export interface SystemHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  database: {
    connected: boolean;
    mode: 'postgresql' | 'in_memory_ephemeral';
    warning?: string;
  };
  version: string;
  environment: string;
}

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
  status?: number;
}
