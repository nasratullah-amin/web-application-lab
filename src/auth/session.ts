import crypto from 'crypto';
import { Response, CookieOptions } from 'express';
import { env } from '../config/env';

export const SESSION_COOKIE_NAME = 'appsec_session';

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function getSessionCookieOptions(): CookieOptions {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: env.SESSION_MAX_AGE_MS,
    path: '/',
  };
}

export function attachSessionCookie(res: Response, rawToken: string): void {
  res.cookie(SESSION_COOKIE_NAME, rawToken, getSessionCookieOptions());
}

export const setSessionCookie = attachSessionCookie;

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
}
