let cachedCsrfToken: string | null = null;

export async function fetchCsrfToken(): Promise<string> {
  try {
    const res = await fetch('/api/auth/csrf', { credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      cachedCsrfToken = data.csrfToken;
      return data.csrfToken;
    }
  } catch (err) {
    console.error('Failed to fetch CSRF token:', err);
  }
  return cachedCsrfToken || '';
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  // Attach CSRF token for state-mutating requests
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    if (!cachedCsrfToken) {
      await fetchCsrfToken();
    }
    if (cachedCsrfToken) {
      headers['x-csrf-token'] = cachedCsrfToken;
    }
  }

  const res = await fetch(endpoint, {
    ...options,
    headers,
    credentials: 'include',
  });

  const contentType = res.headers.get('content-type');
  const isJson = contentType && contentType.includes('application/json');
  const data = isJson ? await res.json() : await res.text();

  if (!res.ok) {
    const errorMsg = data?.error?.message || data?.message || `Request failed with status ${res.status}`;
    throw new Error(errorMsg);
  }

  return data as T;
}

export const api = {
  health: () => apiRequest('/api/health'),
  getCsrf: fetchCsrfToken,

  auth: {
    me: () => apiRequest('/api/auth/me'),
    login: (email: string, password: string) =>
      apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    register: (email: string, password: string, displayName: string) =>
      apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, displayName }),
      }),
    logout: () =>
      apiRequest('/api/auth/logout', {
        method: 'POST',
      }),
  },

  projects: {
    list: () => apiRequest('/api/projects'),
    create: (data: { name: string; description?: string }) =>
      apiRequest('/api/projects', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    get: (id: string) => apiRequest(`/api/projects/${id}`),
    delete: (id: string) =>
      apiRequest(`/api/projects/${id}`, {
        method: 'DELETE',
      }),
  },

  targets: {
    list: (projectId: string) => apiRequest(`/api/projects/${projectId}/targets`),
    create: (
      projectId: string,
      data: {
        name: string;
        url: string;
        environment?: string;
        authorizedScope?: string;
        notes?: string;
      }
    ) =>
      apiRequest(`/api/projects/${projectId}/targets`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    authorize: (
      targetId: string,
      data: {
        authorizationStatus: 'AUTHORIZED' | 'PENDING' | 'REVOKED';
        authorizedScope?: string;
        notes?: string;
      }
    ) =>
      apiRequest(`/api/targets/${targetId}/authorization`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    delete: (targetId: string) =>
      apiRequest(`/api/targets/${targetId}`, {
        method: 'DELETE',
      }),
  },

  securityTests: {
    list: () => apiRequest('/api/security-tests'),
    getCatalog: () => apiRequest('/api/security-tests/catalog'),
  },

  testRuns: {
    list: (projectId: string) => apiRequest(`/api/projects/${projectId}/test-runs`),
    run: (projectId: string, data: { targetId: string; securityTestId: string }) =>
      apiRequest(`/api/projects/${projectId}/test-runs`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    get: (id: string) => apiRequest(`/api/test-runs/${id}`),
  },

  findings: {
    list: (projectId: string, query: { severity?: string; status?: string } = {}) => {
      const params = new URLSearchParams();
      if (query.severity) params.append('severity', query.severity);
      if (query.status) params.append('status', query.status);
      const q = params.toString() ? `?${params.toString()}` : '';
      return apiRequest(`/api/projects/${projectId}/findings${q}`);
    },
    updateStatus: (id: string, status: string) =>
      apiRequest(`/api/findings/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
  },

  reports: {
    list: (projectId: string) => apiRequest(`/api/projects/${projectId}/reports`),
    create: (
      projectId: string,
      data: {
        title: string;
        methodology?: string;
        format?: 'MARKDOWN' | 'JSON' | 'HTML';
      }
    ) =>
      apiRequest(`/api/projects/${projectId}/reports`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    get: (id: string) => apiRequest(`/api/reports/${id}`),
  },

  auditLogs: {
    list: () => apiRequest('/api/audit-logs'),
  },
};
