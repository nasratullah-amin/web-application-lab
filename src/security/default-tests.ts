import { SeverityLevel } from '@prisma/client';

export interface DefaultSecurityTestDef {
  id: string;
  name: string;
  category: string;
  wstgId: string;
  defaultSeverity: SeverityLevel;
  executionPolicy: string;
  description: string;
  safeMetadata: Record<string, any>;
  enabled: boolean;
}

export const DEFAULT_SECURITY_TESTS: DefaultSecurityTestDef[] = [
  {
    id: 'WSTG-CONF-07',
    name: 'HTTP Strict Transport Security & Security Headers Inspection',
    category: 'Configuration and Deployment Management Testing',
    wstgId: 'WSTG-CONF-07',
    defaultSeverity: SeverityLevel.MEDIUM,
    executionPolicy: 'SAFE_PASSIVE',
    description: 'Audits target response headers for HSTS, CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, and Permissions-Policy.',
    safeMetadata: {
      passive: true,
      safeForProduction: true,
      maxExecutionTimeMs: 5000,
    },
    enabled: true,
  },
  {
    id: 'WSTG-INFO-02',
    name: 'Fingerprint Web Server & Technology Header Leaks',
    category: 'Information Gathering',
    wstgId: 'WSTG-INFO-02',
    defaultSeverity: SeverityLevel.LOW,
    executionPolicy: 'SAFE_PASSIVE',
    description: 'Inspects server headers and response banners for detailed software version disclosure (Server, X-Powered-By, etc.).',
    safeMetadata: {
      passive: true,
      safeForProduction: true,
      maxExecutionTimeMs: 5000,
    },
    enabled: true,
  },
  {
    id: 'WSTG-CONF-05',
    name: 'Sensitive Path & Configuration Exposure Probe',
    category: 'Configuration and Deployment Management Testing',
    wstgId: 'WSTG-CONF-05',
    defaultSeverity: SeverityLevel.HIGH,
    executionPolicy: 'SAFE_ACTIVE_PROBE',
    description: 'Probes for sensitive files (e.g., /.env, /.git/HEAD, /robots.txt, /.well-known/security.txt) using non-destructive HEAD/GET requests on authorized targets.',
    safeMetadata: {
      passive: false,
      safeForProduction: true,
      probesCount: 4,
      maxExecutionTimeMs: 10000,
    },
    enabled: true,
  },
  {
    id: 'WSTG-SESS-02',
    name: 'Cookie Security Attributes Verification',
    category: 'Session Management Testing',
    wstgId: 'WSTG-SESS-02',
    defaultSeverity: SeverityLevel.MEDIUM,
    executionPolicy: 'SAFE_PASSIVE',
    description: 'Validates flags (Secure, HttpOnly, SameSite) and domain scope in Set-Cookie headers on authorized target endpoints.',
    safeMetadata: {
      passive: true,
      safeForProduction: true,
      maxExecutionTimeMs: 5000,
    },
    enabled: true,
  },
  {
    id: 'WSTG-APIT-01',
    name: 'HTTP Methods & Verb Tampering Verification',
    category: 'API & Input Validation Testing',
    wstgId: 'WSTG-APIT-01',
    defaultSeverity: SeverityLevel.LOW,
    executionPolicy: 'SAFE_ACTIVE_PROBE',
    description: 'Sends benign OPTIONS and TRACE requests to identify potentially risky or unnecessary HTTP methods enabled on target endpoints.',
    safeMetadata: {
      passive: false,
      safeForProduction: true,
      maxExecutionTimeMs: 5000,
    },
    enabled: true,
  },
  {
    id: 'WSTG-CONF-08',
    name: 'Cross-Origin Resource Sharing (CORS) Policy Validation',
    category: 'Configuration and Deployment Management Testing',
    wstgId: 'WSTG-CONF-08',
    defaultSeverity: SeverityLevel.MEDIUM,
    executionPolicy: 'SAFE_PASSIVE',
    description: 'Inspects Access-Control-Allow-Origin, Access-Control-Allow-Credentials, and wildcards against untrusted origin probes.',
    safeMetadata: {
      passive: false,
      safeForProduction: true,
      maxExecutionTimeMs: 5000,
    },
    enabled: true,
  },
];
