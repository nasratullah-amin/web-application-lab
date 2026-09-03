import { ApiError } from '../errors';

let cachedCsrfToken: string | null = null;
let csrfPromise: Promise<string> | null = null;

export async function fetchCsrfToken(forceRefresh = false): Promise<string> {
  if (cachedCsrfToken && !forceRefresh) {
    return cachedCsrfToken;
  }

  if (csrfPromise && !forceRefresh) {
    return csrfPromise;
  }

  csrfPromise = (async () => {
    try {
      const res = await fetch('/api/auth/csrf', {
        method: 'GET',
        credentials: 'include',
        headers: { 'Accept': 'application/json' },
      });

      if (res.ok) {
        const data = await res.json();
        cachedCsrfToken = data.csrfToken;
        return data.csrfToken;
      }
      return '';
    } catch {
      return '';
    } finally {
      csrfPromise = null;
    }
  })();

  return csrfPromise;
}

export function setCachedCsrfToken(token: string | null): void {
  cachedCsrfToken = token;
}

export function clearCachedCsrfToken(): void {
  cachedCsrfToken = null;
}

const SESSION_TOKEN_KEY = 'appsec_session_token';

export function getSessionToken(): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(SESSION_TOKEN_KEY) : null;
  } catch {
    return null;
  }
}

export function setSessionToken(token: string | null): void {
  try {
    if (typeof localStorage !== 'undefined') {
      if (token) {
        localStorage.setItem(SESSION_TOKEN_KEY, token);
      } else {
        localStorage.removeItem(SESSION_TOKEN_KEY);
      }
    }
  } catch {}
}

export function clearSessionToken(): void {
  setSessionToken(null);
}

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const isMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
  const timeoutMs = options.timeoutMs || 30000;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  // Prepare headers
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = new Headers(options.headers || {});

  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('Accept', 'application/json');

  // Attach session token in Authorization header if available
  const token = getSessionToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // Inject CSRF token on mutating requests
  if (isMutating) {
    if (!cachedCsrfToken) {
      await fetchCsrfToken();
    }
    if (cachedCsrfToken) {
      headers.set('x-csrf-token', cachedCsrfToken);
    }
  }

  try {
    let response = await fetch(endpoint, {
      ...options,
      headers,
      credentials: 'include',
      signal: controller.signal,
    });

    // If 403 CSRF failure on mutating request, refresh token and retry once
    if (response.status === 403 && isMutating) {
      const clone = response.clone();
      try {
        const errJson = await clone.json();
        if (
          errJson?.error?.code === 'CSRF_INVALID' ||
          errJson?.error?.code === 'CSRF_MISSING' ||
          errJson?.error?.code === 'CSRF_TOKEN_INVALID'
        ) {
          const freshToken = await fetchCsrfToken(true);
          if (freshToken) {
            headers.set('x-csrf-token', freshToken);
            response = await fetch(endpoint, {
              ...options,
              headers,
              credentials: 'include',
              signal: controller.signal,
            });
          }
        }
      } catch {
        // proceed with original response
      }
    }

    clearTimeout(timeoutId);

    // Parse response
    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      const code = data?.error?.code || (response.status === 401 ? 'UNAUTHORIZED' : 'ERROR');
      const message = data?.error?.message || data?.message || `Request failed with HTTP ${response.status}`;
      const details = data?.error?.details || data?.details;
      throw new ApiError(message, response.status, code, details);
    }

    // If CSRF token is returned in response payload, update cache
    if (data?.csrfToken) {
      setCachedCsrfToken(data.csrfToken);
    }

    // If session token is returned in response payload, update cache
    if (data?.sessionToken) {
      setSessionToken(data.sessionToken);
    }

    return data as T;
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err instanceof ApiError) {
      throw err;
    }
    if (err.name === 'AbortError') {
      throw new ApiError('Request timed out after ' + timeoutMs + 'ms', 408, 'TIMEOUT');
    }
    throw new ApiError(err.message || 'Network connection failure', 0, 'NETWORK_ERROR');
  }
}
