export class ApiError extends Error {
  code: string;
  status: number;
  details?: unknown;

  constructor(message: string, status = 500, code = 'INTERNAL_ERROR', details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function formatErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'INVALID_CREDENTIALS') {
      return error.message || 'Invalid email or password.';
    }
    if (error.code === 'USER_ALREADY_EXISTS') {
      return error.message || 'A user with this email address already exists.';
    }
    if (error.code === 'PASSWORD_POLICY_VIOLATION' || error.message.includes('Password does not meet policy')) {
      return error.message;
    }
    if (error.status === 401) {
      return error.message && error.message !== 'Unauthorized' && error.message !== 'UNAUTHENTICATED'
        ? error.message
        : 'Your session has expired. Please sign in again.';
    }
    if (error.status === 403) {
      return error.message || 'You do not have authorization to perform this action.';
    }
    if (error.status === 404) {
      return error.message || 'The requested resource was not found.';
    }
    if (error.status === 429) {
      return 'Rate limit reached. Too many requests, please wait a moment.';
    }
    if (error.details && typeof error.details === 'object') {
      const fieldErrors = Object.entries(error.details as Record<string, string[]>)
        .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
        .join('; ');
      if (fieldErrors) return `${error.message}: ${fieldErrors}`;
    }
    return error.message;
  }

  if (error instanceof Error) {
    if (error.name === 'AbortError') {
      return 'The request timed out. Please try again.';
    }
    return error.message;
  }

  return 'An unexpected error occurred. Please check your network connection.';
}
