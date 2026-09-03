import cors from 'cors';
import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

/**
 * Normalizes an origin string (lowercased, removes trailing slash).
 */
function normalizeOrigin(origin: string): string {
  try {
    const url = new URL(origin.trim().toLowerCase());
    return url.origin;
  } catch {
    return origin.trim().toLowerCase().replace(/\/+$/, '');
  }
}

/**
 * Retrieves the normalized list of explicitly allowed origins from configuration.
 */
export function getAllowedOrigins(): string[] {
  const origins = new Set<string>();

  // 1. Configured CORS_ORIGIN (supports comma-separated list)
  if (env.CORS_ORIGIN) {
    const items = env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean);
    for (const item of items) {
      if (item === '*') {
        origins.add('*');
      } else {
        origins.add(normalizeOrigin(item));
      }
    }
  }

  // 2. Configured APP_URL
  if (env.APP_URL) {
    try {
      origins.add(normalizeOrigin(env.APP_URL));
    } catch {}
  }

  // 3. Render automatic external URL environment variable
  if (process.env.RENDER_EXTERNAL_URL) {
    try {
      origins.add(normalizeOrigin(process.env.RENDER_EXTERNAL_URL));
    } catch {}
  }

  return Array.from(origins);
}

/**
 * Validates whether an incoming HTTP Origin header is allowed.
 * - Non-browser requests (no Origin) are always permitted.
 * - Requests matching the server's own Host header (same-origin) are always permitted.
 * - Localhost and 127.0.0.1 are permitted in non-production environments.
 * - Configured whitelist entries and wildcards are respected.
 */
export function isOriginAllowed(origin: string | undefined, reqHost?: string): boolean {
  // Non-browser requests (e.g. curl, server-to-server, unit tests)
  if (!origin) {
    return true;
  }

  const normalized = normalizeOrigin(origin);

  try {
    const originUrl = new URL(normalized);

    // 1. Same-Origin Check: Matches incoming Host header
    if (reqHost) {
      const cleanHost = reqHost.split(':')[0].toLowerCase();
      if (originUrl.hostname === cleanHost) {
        return true;
      }
    }

    // 2. Non-production localhost allowance
    if (env.NODE_ENV !== 'production') {
      if (originUrl.hostname === 'localhost' || originUrl.hostname === '127.0.0.1') {
        return true;
      }
    }

    // 3. Explicit allowed origins
    const allowed = getAllowedOrigins();
    if (allowed.includes('*')) {
      return true;
    }

    for (const item of allowed) {
      if (item === normalized) {
        return true;
      }
    }
  } catch {
    return false;
  }

  return false;
}

/**
 * Production-hardened CORS Middleware.
 * Omits Access-Control-Allow-Origin on disallowed origins without crashing with 500 errors.
 */
export function corsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const reqHost = req.headers.host;
  const originHeader = req.headers.origin;
  const allowed = isOriginAllowed(originHeader, reqHost);

  const corsHandler = cors({
    origin: (requestOrigin, callback) => {
      if (allowed) {
        // Echo back the requesting origin (or true if absent) to allow credentials
        callback(null, requestOrigin || true);
      } else {
        // Disallowed origin: deny without throwing unhandled internal exception
        callback(null, false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-csrf-token',
      'x-requested-with',
      'Accept',
    ],
    exposedHeaders: ['x-csrf-token'],
    maxAge: 86400, // 24 hours
  });

  corsHandler(req, res, next);
}

