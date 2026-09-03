import { Request, Response, NextFunction } from 'express';
import { SESSION_COOKIE_NAME, hashSessionToken } from '../auth/session';
import { sessionRepository } from '../repositories/session.repository';
import { getPermissionsForRole } from '../config/roles';
import { AuthenticatedUser, SessionData } from '../types';

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      sessionData?: SessionData;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  let rawToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (!rawToken) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      rawToken = authHeader.slice(7).trim();
    } else if (req.query?.token && typeof req.query.token === 'string') {
      rawToken = req.query.token.trim();
    }
  }

  if (!rawToken || typeof rawToken !== 'string') {
    res.status(401).json({
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Authentication required. No valid session cookie found.',
      },
    });
    return;
  }

  const hashedToken = hashSessionToken(rawToken);
  const session = await sessionRepository.findById(hashedToken);

  if (!session || session.revoked) {
    res.status(401).json({
      error: {
        code: 'SESSION_INVALID',
        message: 'Session has expired or was revoked.',
      },
    });
    return;
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    res.status(401).json({
      error: {
        code: 'SESSION_EXPIRED',
        message: 'Session has expired.',
      },
    });
    return;
  }

  const user = session.user;
  if (!user || user.status === 'SUSPENDED') {
    res.status(403).json({
      error: {
        code: 'ACCOUNT_SUSPENDED',
        message: 'Your account is suspended. Contact security administrator.',
      },
    });
    return;
  }

  // Touch lastActivityAt in background
  sessionRepository.updateActivity(session.id).catch(() => {});

  req.user = {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    status: user.status,
    permissions: getPermissionsForRole(user.role),
  };

  req.sessionData = {
    sessionId: session.id,
    userId: user.id,
    expiresAt: session.expiresAt,
    ipAddress: session.ipAddress || undefined,
    userAgent: session.userAgent || undefined,
  };

  next();
}
