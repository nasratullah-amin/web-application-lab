import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

export const CSRF_COOKIE_NAME = 'appsec_csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';

const CSRF_VALIDITY_MS = 2 * 60 * 60 * 1000; // 2 hours

export function generateCsrfToken(): string {
  const timestamp = Date.now().toString();
  const randomBytes = crypto.randomBytes(16).toString('hex');
  const payload = `${timestamp}:${randomBytes}`;
  const signature = crypto
    .createHmac('sha256', env.CSRF_SECRET)
    .update(payload)
    .digest('hex');

  return `${payload}:${signature}`;
}

export function verifyCsrfToken(token: string): boolean {
  if (!token || typeof token !== 'string') return false;

  const parts = token.split(':');
  if (parts.length !== 3) return false;

  const [timestampStr, randomBytes, receivedSignature] = parts;
  const timestamp = parseInt(timestampStr, 10);

  if (isNaN(timestamp)) return false;

  // Reject expired tokens
  if (Date.now() - timestamp > CSRF_VALIDITY_MS) {
    return false;
  }

  // Verify HMAC signature in constant time
  const payload = `${timestampStr}:${randomBytes}`;
  const expectedSignature = crypto
    .createHmac('sha256', env.CSRF_SECRET)
    .update(payload)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(
      Buffer.from(receivedSignature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
  } catch {
    return false;
  }
}

export function attachCsrfCookie(res: Response, token: string): void {
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false, // Accessible to client-side JS so frontend can include in x-csrf-token header
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
}

export const setCsrfCookie = attachCsrfCookie;

export function csrfProtectionMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Safe HTTP methods do not change state
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  // Allow registration and login without pre-existing session CSRF
  if (
    req.path.endsWith('/auth/login') ||
    req.path.endsWith('/auth/register')
  ) {
    return next();
  }

  const tokenFromHeader = req.headers[CSRF_HEADER_NAME] as string | undefined;

  if (!tokenFromHeader || !verifyCsrfToken(tokenFromHeader)) {
    res.status(403).json({
      error: {
        code: 'CSRF_TOKEN_INVALID',
        message: 'Invalid, missing, or expired CSRF token in x-csrf-token header.',
      },
    });
    return;
  }

  next();
}
