import { User, Role, UserStatus, AuditOutcome } from '@prisma/client';
import { userRepository } from '../repositories/user.repository';
import { sessionRepository } from '../repositories/session.repository';
import { auditRepository } from '../repositories/audit.repository';
import { hashPassword, verifyPassword, validatePasswordPolicy } from '../auth/password';
import { generateSessionToken, hashSessionToken } from '../auth/session';
import { env } from '../config/env';
import { AuthenticatedUser } from '../types';
import { getPermissionsForRole } from '../config/roles';

export class AuthService {
  async register(
    email: string,
    password: string,
    displayName: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ user: AuthenticatedUser; sessionToken: string }> {
    const policy = validatePasswordPolicy(password);
    if (!policy.valid) {
      throw new Error(`Password does not meet policy: ${policy.errors.join(' ')}`);
    }

    const existing = await userRepository.findByEmail(email);
    if (existing) {
      await auditRepository.log({
        action: 'auth:register:duplicate',
        resourceType: 'User',
        ipAddress,
        userAgent,
        outcome: AuditOutcome.FAILURE,
        metadata: { emailAttempted: email },
      });
      throw new Error('USER_ALREADY_EXISTS');
    }

    const passwordHash = await hashPassword(password);
    const newUser = await userRepository.create({
      email,
      passwordHash,
      displayName,
      role: Role.USER,
      status: UserStatus.ACTIVE,
    });

    const rawToken = generateSessionToken();
    const tokenHash = hashSessionToken(rawToken);
    const expiresAt = new Date(Date.now() + env.SESSION_MAX_AGE_MS);

    await sessionRepository.create({
      id: tokenHash,
      userId: newUser.id,
      expiresAt,
      ipAddress,
      userAgent,
    });

    await auditRepository.log({
      actorId: newUser.id,
      actorEmail: newUser.email,
      actorRole: newUser.role,
      action: 'auth:register:success',
      resourceType: 'User',
      resourceId: newUser.id,
      ipAddress,
      userAgent,
      outcome: AuditOutcome.SUCCESS,
    });

    const safeUser: AuthenticatedUser = {
      id: newUser.id,
      email: newUser.email,
      displayName: newUser.displayName,
      role: newUser.role,
      status: newUser.status,
      permissions: getPermissionsForRole(newUser.role),
    };

    return { user: safeUser, sessionToken: rawToken };
  }

  async login(
    email: string,
    password: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ user: AuthenticatedUser; sessionToken: string }> {
    const user = await userRepository.findByEmail(email);

    // Generic error to prevent user enumeration
    if (!user) {
      await auditRepository.log({
        action: 'auth:login:failure',
        resourceType: 'User',
        ipAddress,
        userAgent,
        outcome: AuditOutcome.FAILURE,
        metadata: { attemptedEmail: email, reason: 'User not found' },
      });
      throw new Error('INVALID_CREDENTIALS');
    }

    if (user.status === UserStatus.SUSPENDED) {
      await auditRepository.log({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'auth:login:suspended',
        resourceType: 'User',
        resourceId: user.id,
        ipAddress,
        userAgent,
        outcome: AuditOutcome.DENIED,
      });
      throw new Error('ACCOUNT_SUSPENDED');
    }

    const isValid = await verifyPassword(user.passwordHash, password);
    if (!isValid) {
      await auditRepository.log({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'auth:login:failure',
        resourceType: 'User',
        resourceId: user.id,
        ipAddress,
        userAgent,
        outcome: AuditOutcome.FAILURE,
        metadata: { reason: 'Password mismatch' },
      });
      throw new Error('INVALID_CREDENTIALS');
    }

    // Session rotation on successful login
    const rawToken = generateSessionToken();
    const tokenHash = hashSessionToken(rawToken);
    const expiresAt = new Date(Date.now() + env.SESSION_MAX_AGE_MS);

    await sessionRepository.create({
      id: tokenHash,
      userId: user.id,
      expiresAt,
      ipAddress,
      userAgent,
    });

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'auth:login:success',
      resourceType: 'Session',
      ipAddress,
      userAgent,
      outcome: AuditOutcome.SUCCESS,
    });

    const safeUser: AuthenticatedUser = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      status: user.status,
      permissions: getPermissionsForRole(user.role),
    };

    return { user: safeUser, sessionToken: rawToken };
  }

  async logout(rawToken?: string, user?: AuthenticatedUser): Promise<void> {
    if (rawToken) {
      const tokenHash = hashSessionToken(rawToken);
      await sessionRepository.revoke(tokenHash);
    }

    if (user) {
      await auditRepository.log({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'auth:logout',
        resourceType: 'Session',
        outcome: AuditOutcome.SUCCESS,
      });
    }
  }

  async changePassword(
    userId: string,
    currentPass: string,
    newPass: string,
    ipAddress?: string
  ): Promise<void> {
    const user = await userRepository.findById(userId);
    if (!user) throw new Error('USER_NOT_FOUND');

    const validCurrent = await verifyPassword(user.passwordHash, currentPass);
    if (!validCurrent) {
      await auditRepository.log({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'auth:password_change:failure',
        resourceType: 'User',
        resourceId: user.id,
        ipAddress,
        outcome: AuditOutcome.FAILURE,
      });
      throw new Error('INVALID_CURRENT_PASSWORD');
    }

    const policy = validatePasswordPolicy(newPass);
    if (!policy.valid) {
      throw new Error(`New password does not meet policy: ${policy.errors.join(' ')}`);
    }

    const newHash = await hashPassword(newPass);
    await userRepository.update(user.id, { passwordHash: newHash });

    // Invalidate all existing sessions on password change for security
    await sessionRepository.revokeAllForUser(user.id);

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'auth:password_change:success',
      resourceType: 'User',
      resourceId: user.id,
      ipAddress,
      outcome: AuditOutcome.SUCCESS,
    });
  }

  async updateProfile(
    userId: string,
    displayName: string,
    ipAddress?: string
  ): Promise<Omit<User, 'passwordHash'>> {
    const user = await userRepository.findById(userId);
    if (!user) throw new Error('USER_NOT_FOUND');

    const updated = await userRepository.update(user.id, {
      displayName: displayName.trim(),
    });
    if (!updated) throw new Error('USER_NOT_FOUND');

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'auth:profile_updated',
      resourceType: 'User',
      resourceId: user.id,
      ipAddress,
      outcome: AuditOutcome.SUCCESS,
      metadata: {
        oldDisplayName: user.displayName,
        newDisplayName: updated.displayName,
      },
    });

    const { passwordHash: _, ...safeUser } = updated;
    return safeUser;
  }
}

export const authService = new AuthService();
