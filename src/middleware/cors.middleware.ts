import cors from 'cors';
import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

function normalizeOrigin(origin: string): string {
  try {
    const url = new URL(origin.trim().toLowerCase());
    return url.origin;
  } catch {
    return origin.trim().toLowerCase().replace(/\/+$/, '');
  }
}

export function getAllowedOrigins(): string[] {
  const origins = new Set<string>();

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

  if (env.APP_URL) {
    try {
      origins.add(normalizeOrigin(env.APP_URL));
    } catch {}
  }

  if (process.env.RENDER_EXTERNAL_URL) {
    try {
      origins.add(normalizeOrigin(process.env.RENDER_EXTERNAL_URL));
    } catch {}
  }

  return Array.from(origins);
}

export function isOriginAllowed(origin: string | undefined, reqHost?: string): boolean {
  if (!origin) {
    return true;
  }

  const normalized = normalizeOrigin(origin);

  try {
    const originUrl = new URL(normalized);

    if (reqHost) {
      const cleanHost = reqHost.split(':')[0].toLowerCase();
      if (originUrl.hostname === cleanHost) {
        return true;
      }
    }

    if (env.NODE_ENV !== 'production') {
      if (
        originUrl.hostname === 'localhost' ||
        originUrl.hostname === '127.0.0.1' ||
        originUrl.hostname.endsWith('.run.app') ||
        originUrl.hostname.endsWith('.google.com') ||
        originUrl.hostname.endsWith('googleusercontent.com')
      ) {
        return true;
      }
    }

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

export function corsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const reqHost = req.headers.host;
  const originHeader = req.headers.origin;
  const allowed = isOriginAllowed(originHeader, reqHost);

  const corsHandler = cors({
    origin: (requestOrigin, callback) => {
      if (allowed) {
        callback(null, requestOrigin || true);
      } else {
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
    maxAge: 86400,
  });

  corsHandler(req, res, next);
}

