import { describe, it, expect } from 'vitest';
import { generateCsrfToken, verifyCsrfToken } from '../src/auth/csrf';

describe('CSRF Defense Mechanisms', () => {
  it('generates a valid cryptographically signed HMAC token', () => {
    const token = generateCsrfToken();
    expect(typeof token).toBe('string');
    expect(token.split(':')).toHaveLength(3);
    expect(verifyCsrfToken(token)).toBe(true);
  });

  it('rejects tampered or forged CSRF tokens', () => {
    const token = generateCsrfToken();
    const parts = token.split(':');

    // Tamper with timestamp
    const tamperedTimestamp = `${parseInt(parts[0], 10) + 1000}:${parts[1]}:${parts[2]}`;
    expect(verifyCsrfToken(tamperedTimestamp)).toBe(false);

    // Tamper with random bytes
    const tamperedPayload = `${parts[0]}:deadbeefdeadbeefdeadbeefdeadbeef:${parts[2]}`;
    expect(verifyCsrfToken(tamperedPayload)).toBe(false);

    // Tamper with signature
    const tamperedSignature = `${parts[0]}:${parts[1]}:0000000000000000000000000000000000000000000000000000000000000000`;
    expect(verifyCsrfToken(tamperedSignature)).toBe(false);
  });

  it('rejects malformed tokens and empty values', () => {
    expect(verifyCsrfToken('')).toBe(false);
    expect(verifyCsrfToken('invalid')).toBe(false);
    expect(verifyCsrfToken('123:456')).toBe(false);
  });

  describe('CSRF Protection Middleware', () => {
    it('allows safe methods (GET, HEAD, OPTIONS) without token', async () => {
      const { csrfProtectionMiddleware } = await import('../src/auth/csrf');
      const safeMethods = ['GET', 'HEAD', 'OPTIONS'];

      for (const method of safeMethods) {
        let nextCalled = false;
        const req = { method, path: '/api/projects', headers: {} } as any;
        const res = {} as any;
        csrfProtectionMiddleware(req, res, () => {
          nextCalled = true;
        });
        expect(nextCalled).toBe(true);
      }
    });

    it('blocks state-changing requests (POST, DELETE) when token is missing', async () => {
      const { csrfProtectionMiddleware } = await import('../src/auth/csrf');
      let statusSent = 0;
      let jsonSent: any = null;

      const req = { method: 'POST', path: '/api/projects', headers: {} } as any;
      const res = {
        status: (code: number) => {
          statusSent = code;
          return {
            json: (data: any) => {
              jsonSent = data;
            },
          };
        },
      } as any;

      csrfProtectionMiddleware(req, res, () => {});
      expect(statusSent).toBe(403);
      expect(jsonSent.error.code).toBe('CSRF_TOKEN_INVALID');
    });

    it('blocks state-changing requests when token is tampered', async () => {
      const { csrfProtectionMiddleware } = await import('../src/auth/csrf');
      let statusSent = 0;
      let jsonSent: any = null;

      const req = {
        method: 'DELETE',
        path: '/api/targets/123',
        headers: { 'x-csrf-token': 'forged-token-value' },
      } as any;
      const res = {
        status: (code: number) => {
          statusSent = code;
          return {
            json: (data: any) => {
              jsonSent = data;
            },
          };
        },
      } as any;

      csrfProtectionMiddleware(req, res, () => {});
      expect(statusSent).toBe(403);
      expect(jsonSent.error.code).toBe('CSRF_TOKEN_INVALID');
    });

    it('permits state-changing requests when valid HMAC CSRF token is provided', async () => {
      const { csrfProtectionMiddleware } = await import('../src/auth/csrf');
      const validToken = generateCsrfToken();
      let nextCalled = false;

      const req = {
        method: 'POST',
        path: '/api/projects',
        headers: { 'x-csrf-token': validToken },
      } as any;
      const res = {} as any;

      csrfProtectionMiddleware(req, res, () => {
        nextCalled = true;
      });
      expect(nextCalled).toBe(true);
    });
  });
});
