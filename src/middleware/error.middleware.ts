import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

export class AppError extends Error {
  statusCode: number;
  code: string;
  details?: unknown;

  constructor(message: string, statusCode = 500, code = 'INTERNAL_ERROR', details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // If response has already started streaming, delegate to default express handler
  if (res.headersSent) {
    return next(err);
  }

  // Handle explicit AppError instances
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
    return;
  }

  // Handle password policy violations
  if (err.message && err.message.startsWith('Password does not meet policy:')) {
    res.status(400).json({
      error: {
        code: 'PASSWORD_POLICY_VIOLATION',
        message: err.message,
      },
    });
    return;
  }

  // Handle common business logic error messages thrown by services
  const knownErrors: Record<string, { status: number; code: string; message: string }> = {
    PROJECT_NOT_FOUND: { status: 404, code: 'NOT_FOUND', message: 'Requested project was not found.' },
    TARGET_NOT_FOUND: { status: 404, code: 'NOT_FOUND', message: 'Requested target was not found.' },
    FINDING_NOT_FOUND: { status: 404, code: 'NOT_FOUND', message: 'Requested security finding was not found.' },
    REPORT_NOT_FOUND: { status: 404, code: 'NOT_FOUND', message: 'Requested security report was not found.' },
    TEST_RUN_NOT_FOUND: { status: 404, code: 'NOT_FOUND', message: 'Requested test run was not found.' },
    SECURITY_TEST_NOT_AVAILABLE: { status: 404, code: 'NOT_FOUND', message: 'The requested security test is not available or disabled.' },
    FORBIDDEN_PROJECT_ACCESS: { status: 403, code: 'FORBIDDEN', message: 'You do not have authorization to access or modify this project.' },
    FORBIDDEN_RESOURCE: { status: 403, code: 'FORBIDDEN', message: 'You do not have authorization to access or modify this resource.' },
    USER_ALREADY_EXISTS: { status: 409, code: 'CONFLICT', message: 'A user with this email address already exists.' },
    INVALID_CREDENTIALS: { status: 401, code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' },
    ACCOUNT_SUSPENDED: { status: 403, code: 'ACCOUNT_SUSPENDED', message: 'Your account is suspended. Contact security administrator.' },
    USER_NOT_FOUND: { status: 404, code: 'NOT_FOUND', message: 'User was not found.' },
    INVALID_CURRENT_PASSWORD: { status: 400, code: 'INVALID_CURRENT_PASSWORD', message: 'The current password provided is incorrect.' },
    TARGET_NOT_AUTHORIZED: { status: 400, code: 'TARGET_NOT_AUTHORIZED', message: 'Target is not in AUTHORIZED status. Security testing is prohibited.' },
  };

  if (err.message && knownErrors[err.message]) {
    const known = knownErrors[err.message];
    res.status(known.status).json({
      error: {
        code: known.code,
        message: known.message,
      },
    });
    return;
  }

  // Generic 500 fallback - NEVER expose stack traces or internal DB details in production!
  const isProd = env.NODE_ENV === 'production';
  console.error('[Internal Error]:', err.stack || err.message || err);

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: isProd
        ? 'An unexpected error occurred. Please contact the security team.'
        : err.message || 'Internal server error',
    },
  });
}
