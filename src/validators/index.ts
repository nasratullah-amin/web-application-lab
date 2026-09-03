import { z } from 'zod';
import { TargetEnvironment, AuthorizationStatus, FindingStatus, ReportFormat, SeverityLevel } from '@prisma/client';

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(25),
});

export const uuidParamSchema = z.object({
  id: z.string().min(1, 'Identifier is required'),
});

export const projectTargetParamsSchema = z.object({
  id: z.string().min(1, 'Project ID is required'),
  targetId: z.string().optional(),
});

// Auth Validators
export const registerSchema = z.object({
  email: z.string().trim().email('Invalid email address format'),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters long')
    .max(128, 'Password must not exceed 128 characters'),
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters').max(64),
});

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2, 'Display name must be at least 2 characters').max(64),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address format'),
  password: z.string().min(1, 'Password is required'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(10, 'New password must be at least 10 characters long')
    .max(128, 'New password must not exceed 128 characters'),
});

// Project Validators
export const createProjectSchema = z.object({
  name: z.string().trim().min(3, 'Project name must be at least 3 characters').max(100),
  description: z.string().trim().max(500).optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().trim().min(3).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  status: z.enum(['ACTIVE', 'ARCHIVED']).optional(),
});

// Target Validators
export const createTargetSchema = z.object({
  name: z.string().trim().min(2, 'Target name must be at least 2 characters').max(100),
  url: z.string().trim().url('Must provide a valid target URL (e.g. https://target.example.com)'),
  environment: z.nativeEnum(TargetEnvironment).default(TargetEnvironment.LAB),
  authorizedScope: z.string().trim().max(255).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const updateTargetAuthorizationSchema = z.object({
  authorizationStatus: z.nativeEnum(AuthorizationStatus),
  authorizedScope: z.string().trim().max(255).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const updateTargetSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  url: z.string().trim().url().optional(),
  environment: z.nativeEnum(TargetEnvironment).optional(),
  authorizedScope: z.string().trim().max(255).optional(),
  notes: z.string().trim().max(1000).optional(),
});

// Test Run Validators
export const createTestRunSchema = z.object({
  targetId: z.string().min(1, 'Target ID is required'),
  securityTestId: z.string().min(1, 'Security Test ID is required'),
});

// Finding Validators
export const createFindingSchema = z.object({
  targetId: z.string().min(1, 'Target ID is required'),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(150),
  description: z.string().trim().min(5, 'Description is required'),
  severity: z.nativeEnum(SeverityLevel),
  confidence: z.enum(['CERTAIN', 'FIRM', 'TENTATIVE']).optional(),
  cvssScore: z.number().min(0).max(10).optional(),
  wstgId: z.string().trim().max(50).optional(),
  affectedUrl: z.string().trim().url().optional(),
  remediation: z.string().trim().optional(),
  references: z.string().trim().optional(),
  status: z.nativeEnum(FindingStatus).optional(),
  evidence: z.any().optional(),
});

export const updateFindingSchema = z.object({
  title: z.string().trim().min(3).max(150).optional(),
  description: z.string().trim().min(5).optional(),
  severity: z.nativeEnum(SeverityLevel).optional(),
  confidence: z.enum(['CERTAIN', 'FIRM', 'TENTATIVE']).optional(),
  cvssScore: z.number().min(0).max(10).optional(),
  wstgId: z.string().trim().max(50).optional(),
  affectedUrl: z.string().trim().url().optional(),
  remediation: z.string().trim().optional(),
  references: z.string().trim().optional(),
  status: z.nativeEnum(FindingStatus).optional(),
  evidence: z.any().optional(),
});

export const updateFindingStatusSchema = z.object({
  status: z.nativeEnum(FindingStatus),
});

export const listFindingsQuerySchema = paginationSchema.extend({
  severity: z.nativeEnum(SeverityLevel).optional(),
  status: z.nativeEnum(FindingStatus).optional(),
});

// Report Validators
export const createReportSchema = z.object({
  title: z.string().trim().min(3, 'Report title must be at least 3 characters').max(120),
  methodology: z.string().trim().min(10, 'Methodology must be documented').default(
    'OWASP Web Security Testing Guide (WSTG v4.2) methodology with authorized scope inspection.'
  ),
  format: z.nativeEnum(ReportFormat).default(ReportFormat.MARKDOWN),
});
