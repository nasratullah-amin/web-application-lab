import { apiRequest, getSessionToken } from './client';
import {
  User,
  Project,
  Target,
  SecurityTest,
  TestRun,
  Finding,
  SecurityReport,
  AuditLog,
  FileAsset,
  PaginatedResponse,
  SystemHealth,
  AuthorizationStatus,
  FindingStatus,
  SeverityLevel,
  TargetEnvironment,
  ReportFormat,
} from '../../types/frontend';

export const api = {
  health: () => apiRequest<SystemHealth>('/api/health'),

  auth: {
    me: () => apiRequest<{ user: User; csrfToken: string }>('/api/auth/me'),
    login: (email: string, password: string) =>
      apiRequest<{ user: User; csrfToken: string; sessionToken?: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    register: (email: string, password: string, displayName: string) =>
      apiRequest<{ user: User; csrfToken: string; sessionToken?: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, displayName }),
      }),
    logout: () =>
      apiRequest<{ success: boolean; message: string }>('/api/auth/logout', {
        method: 'POST',
      }),
    changePassword: (currentPassword: string, newPassword: string) =>
      apiRequest<{ success: boolean; message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      }),
    updateProfile: (displayName: string) =>
      apiRequest<{ user: User; message: string }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ displayName }),
      }),
  },

  projects: {
    list: (page = 1, limit = 25) =>
      apiRequest<PaginatedResponse<Project>>(`/api/projects?page=${page}&limit=${limit}`),
    create: (data: { name: string; description?: string }) =>
      apiRequest<{ project: Project }>('/api/projects', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    get: (id: string) => apiRequest<{ project: Project }>(`/api/projects/${id}`),
    update: (id: string, data: { name?: string; description?: string; status?: 'ACTIVE' | 'ARCHIVED' }) =>
      apiRequest<{ project: Project }>(`/api/projects/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (id: string) =>
      apiRequest<{ success: boolean; message: string }>(`/api/projects/${id}`, {
        method: 'DELETE',
      }),
  },

  targets: {
    list: (projectId: string, page = 1, limit = 50) =>
      apiRequest<PaginatedResponse<Target>>(
        `/api/projects/${projectId}/targets?page=${page}&limit=${limit}`
      ),
    create: (
      projectId: string,
      data: {
        name: string;
        url: string;
        environment?: TargetEnvironment;
        authorizedScope?: string;
        notes?: string;
      }
    ) =>
      apiRequest<{ target: Target }>(`/api/projects/${projectId}/targets`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    get: (id: string) => apiRequest<{ target: Target }>(`/api/targets/${id}`),
    updateAuthorization: (
      targetId: string,
      data: {
        authorizationStatus: AuthorizationStatus;
        authorizedScope?: string;
        notes?: string;
      }
    ) =>
      apiRequest<{ target: Target }>(`/api/targets/${targetId}/authorization`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    update: (
      targetId: string,
      data: {
        name?: string;
        url?: string;
        environment?: TargetEnvironment;
        authorizedScope?: string;
        notes?: string;
      }
    ) =>
      apiRequest<{ target: Target }>(`/api/targets/${targetId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (targetId: string) =>
      apiRequest<{ success: boolean; message: string }>(`/api/targets/${targetId}`, {
        method: 'DELETE',
      }),
  },

  securityTests: {
    list: (category?: string) => {
      const q = category ? `?category=${encodeURIComponent(category)}` : '';
      return apiRequest<{ tests: SecurityTest[] }>(`/api/security-tests${q}`);
    },
    getCategories: () =>
      apiRequest<{ categories: Record<string, { code: string; name: string; description: string }> }>(
        '/api/security-tests/categories'
      ),
    getCatalog: () =>
      apiRequest<{ catalog: Record<string, any> }>('/api/security-tests/catalog'),
    get: (id: string) => apiRequest<{ test: SecurityTest }>(`/api/security-tests/${id}`),
  },

  testRuns: {
    list: (projectId: string, page = 1, limit = 50) =>
      apiRequest<PaginatedResponse<TestRun>>(
        `/api/projects/${projectId}/test-runs?page=${page}&limit=${limit}`
      ),
    create: (projectId: string, data: { targetId: string; securityTestId: string }) =>
      apiRequest<{ testRun: TestRun; result: any }>(`/api/projects/${projectId}/test-runs`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    get: (id: string) => apiRequest<{ testRun: TestRun }>(`/api/test-runs/${id}`),
  },

  findings: {
    list: (
      projectId: string,
      query: { severity?: SeverityLevel; status?: FindingStatus; page?: number; limit?: number } = {}
    ) => {
      const params = new URLSearchParams();
      if (query.severity) params.append('severity', query.severity);
      if (query.status) params.append('status', query.status);
      if (query.page) params.append('page', query.page.toString());
      if (query.limit) params.append('limit', query.limit.toString());
      const q = params.toString() ? `?${params.toString()}` : '';
      return apiRequest<PaginatedResponse<Finding>>(`/api/projects/${projectId}/findings${q}`);
    },
    create: (
      projectId: string,
      data: {
        targetId: string;
        title: string;
        description: string;
        severity: SeverityLevel;
        confidence?: string;
        cvssScore?: number;
        wstgId?: string;
        affectedUrl?: string;
        remediation?: string;
        references?: string;
        status?: FindingStatus;
        evidence?: any;
      }
    ) =>
      apiRequest<{ finding: Finding }>(`/api/projects/${projectId}/findings`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    get: (id: string) => apiRequest<{ finding: Finding }>(`/api/findings/${id}`),
    update: (
      id: string,
      data: Partial<{
        title: string;
        description: string;
        severity: SeverityLevel;
        confidence: string;
        cvssScore: number;
        wstgId: string;
        affectedUrl: string;
        remediation: string;
        references: string;
        status: FindingStatus;
        evidence: any;
      }>
    ) =>
      apiRequest<{ finding: Finding }>(`/api/findings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    updateStatus: (id: string, status: FindingStatus) =>
      apiRequest<{ finding: Finding }>(`/api/findings/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    delete: (id: string) =>
      apiRequest<{ success: boolean; message: string }>(`/api/findings/${id}`, {
        method: 'DELETE',
      }),
  },

  reports: {
    list: (projectId: string, page = 1, limit = 25) =>
      apiRequest<PaginatedResponse<SecurityReport>>(
        `/api/projects/${projectId}/reports?page=${page}&limit=${limit}`
      ),
    create: (
      projectId: string,
      data: {
        title: string;
        methodology?: string;
        format?: ReportFormat;
      }
    ) =>
      apiRequest<{ report: SecurityReport }>(`/api/projects/${projectId}/reports`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    get: (id: string) => apiRequest<{ report: SecurityReport }>(`/api/reports/${id}`),
    delete: (id: string) =>
      apiRequest<{ success: boolean; message: string }>(`/api/reports/${id}`, {
        method: 'DELETE',
      }),
  },

  auditLogs: {
    list: (page = 1, limit = 50) =>
      apiRequest<PaginatedResponse<AuditLog>>(`/api/audit-logs?page=${page}&limit=${limit}`),
  },

  files: {
    list: (projectId: string) =>
      apiRequest<{ assets: FileAsset[] }>(`/api/projects/${projectId}/files`),
    upload: (projectId: string, file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return apiRequest<{ asset: FileAsset }>(`/api/projects/${projectId}/files`, {
        method: 'POST',
        body: formData,
      });
    },
    delete: (id: string) =>
      apiRequest<{ success: boolean; message: string }>(`/api/files/${id}`, {
        method: 'DELETE',
      }),
    downloadUrl: (fileId: string) => {
      const token = getSessionToken();
      return token
        ? `/api/files/${fileId}/download?token=${encodeURIComponent(token)}`
        : `/api/files/${fileId}/download`;
    },
  },
};
