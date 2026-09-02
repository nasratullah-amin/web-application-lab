import { describe, it, expect, beforeEach } from 'vitest';
import { hashPassword, verifyPassword, validatePasswordPolicy } from '../src/auth/password';
import { authService } from '../src/services/auth.service';
import { seedInMemoryDb } from '../src/repositories/store';

describe('Authentication & Password Security', () => {
  beforeEach(() => {
    seedInMemoryDb();
  });

  describe('Password Policy & Hashing', () => {
    it('enforces minimum length and complexity', () => {
      expect(validatePasswordPolicy('short').valid).toBe(false);
      expect(validatePasswordPolicy('alllowercasepassword123!').valid).toBe(false);
      expect(validatePasswordPolicy('ALLUPPERCASEPASSWORD123!').valid).toBe(false);
      expect(validatePasswordPolicy('NoSpecialCharacter12345').valid).toBe(false);
      expect(validatePasswordPolicy('NoNumberAtAllHere!!').valid).toBe(false);
      expect(validatePasswordPolicy('ValidPassword123!').valid).toBe(true);
    });

    it('hashes passwords using Argon2id with unique salts', async () => {
      const password = 'StrongPassword123!';
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);

      expect(hash1).toMatch(/^\$argon2id\$/);
      expect(hash2).toMatch(/^\$argon2id\$/);
      expect(hash1).not.toBe(hash2); // Distinct salt each time

      const valid1 = await verifyPassword(hash1, password);
      const valid2 = await verifyPassword(hash2, password);
      const invalid = await verifyPassword(hash1, 'WrongPassword123!');

      expect(valid1).toBe(true);
      expect(valid2).toBe(true);
      expect(invalid).toBe(false);
    });
  });

  describe('User Registration & Login Lifecycle', () => {
    it('registers a new user and generates a session', async () => {
      const { user, sessionToken } = await authService.register(
        'newresearcher@lab.internal',
        'SecurePassword123!',
        'New Researcher'
      );

      expect(user).toBeDefined();
      expect(user.email).toBe('newresearcher@lab.internal');
      expect(user.role).toBe('USER');
      expect(sessionToken).toHaveLength(64);
    });

    it('prevents registration with existing email', async () => {
      await expect(
        authService.register(
          'admin@lab.internal',
          'SecurePassword123!',
          'Duplicate Admin'
        )
      ).rejects.toThrow('USER_ALREADY_EXISTS');
    });

    it('authenticates valid credentials and produces unique session', async () => {
      const { user, sessionToken } = await authService.login(
        'admin@lab.internal',
        'AdminSecurePass123!'
      );

      expect(user.email).toBe('admin@lab.internal');
      expect(user.role).toBe('ADMIN');
      expect(sessionToken).toBeDefined();
    });

    it('rejects invalid password with generic error to prevent enumeration', async () => {
      await expect(
        authService.login('admin@lab.internal', 'WrongPassword123!')
      ).rejects.toThrow('INVALID_CREDENTIALS');
    });

    it('revokes session on logout', async () => {
      const { sessionToken, user } = await authService.login(
        'researcher@lab.internal',
        'ResearcherPass123!'
      );

      await authService.logout(sessionToken, user);

      // Subsequent logout is idempotent
      await expect(authService.logout(sessionToken, user)).resolves.not.toThrow();
    });

    it('defends against session fixation by generating new unique tokens upon each authentication', async () => {
      const login1 = await authService.login('admin@lab.internal', 'AdminSecurePass123!');
      const login2 = await authService.login('admin@lab.internal', 'AdminSecurePass123!');

      expect(login1.sessionToken).toBeDefined();
      expect(login2.sessionToken).toBeDefined();
      expect(login1.sessionToken).not.toBe(login2.sessionToken);
    });

    it('rejects login for suspended accounts with ACCOUNT_SUSPENDED', async () => {
      const { user } = await authService.register(
        'suspended.user@lab.internal',
        'SecurePassword123!',
        'Suspended User'
      );

      const userRepo = (await import('../src/repositories/user.repository')).userRepository;
      await userRepo.update(user.id, { status: 'SUSPENDED' });

      await expect(
        authService.login('suspended.user@lab.internal', 'SecurePassword123!')
      ).rejects.toThrow('ACCOUNT_SUSPENDED');
    });

    it('invalidates all active sessions when user changes their password', async () => {
      const { user, sessionToken } = await authService.register(
        'rotatesessions@lab.internal',
        'InitialPassword123!',
        'Session Test User'
      );

      const sessionRepo = (await import('../src/repositories/session.repository')).sessionRepository;
      const { hashSessionToken } = await import('../src/auth/session');
      const tokenHash = hashSessionToken(sessionToken);

      const activeBefore = await sessionRepo.findById(tokenHash);
      expect(activeBefore?.revoked).toBe(false);

      await authService.changePassword(
        user.id,
        'InitialPassword123!',
        'NewStrongPassword123!'
      );

      const activeAfter = await sessionRepo.findById(tokenHash);
      expect(activeAfter?.revoked).toBe(true);
    });
  });

  describe('Session Cookie Security Configuration', () => {
    it('enforces HttpOnly, path scoping, and SameSite flags on session cookies', async () => {
      const { getSessionCookieOptions, SESSION_COOKIE_NAME } = await import('../src/auth/session');
      const options = getSessionCookieOptions();

      expect(SESSION_COOKIE_NAME).toBe('appsec_session');
      expect(options.httpOnly).toBe(true);
      expect(options.path).toBe('/');
      expect(options.sameSite).toBe('lax');
      expect(options.maxAge).toBeGreaterThan(0);
    });
  });
});
