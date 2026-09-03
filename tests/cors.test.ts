import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../server';
import { isOriginAllowed, getAllowedOrigins } from '../src/middleware/cors.middleware';

describe('CORS Forensic Verification', () => {
  it('should permit non-browser requests without origin header', () => {
    expect(isOriginAllowed(undefined)).toBe(true);
  });

  it('should permit same-origin requests matching Host header', () => {
    expect(
      isOriginAllowed(
        'https://web-application-security-lab.onrender.com',
        'web-application-security-lab.onrender.com'
      )
    ).toBe(true);

    expect(
      isOriginAllowed(
        'http://localhost:3000',
        'localhost:3000'
      )
    ).toBe(true);
  });

  it('should permit localhost origins in non-production mode', () => {
    expect(isOriginAllowed('http://localhost:5173')).toBe(true);
    expect(isOriginAllowed('http://127.0.0.1:3000')).toBe(true);
  });

  it('should reject unauthorized cross-origin requests with typo domain (onzender.com)', () => {
    expect(
      isOriginAllowed(
        'https://web-application-security-lab.onzender.com',
        'web-application-security-lab.onrender.com'
      )
    ).toBe(false);
  });

  it('should not throw 500 when disallowed origin makes a request', async () => {
    const app = await createApp();
    const res = await request(app)
      .get('/api/health')
      .set('Host', 'web-application-security-lab.onrender.com')
      .set('Origin', 'https://web-application-security-lab.onzender.com');

    // Must not crash or return 500 INTERNAL_SERVER_ERROR
    expect(res.status).not.toBe(500);
    // Disallowed origin should NOT have Access-Control-Allow-Origin header
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('should set Access-Control-Allow-Origin for legitimate same-origin request', async () => {
    const app = await createApp();
    const res = await request(app)
      .get('/api/health')
      .set('Host', 'web-application-security-lab.onrender.com')
      .set('Origin', 'https://web-application-security-lab.onrender.com');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(
      'https://web-application-security-lab.onrender.com'
    );
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('should cleanly handle OPTIONS preflight from allowed origin', async () => {
    const app = await createApp();
    const res = await request(app)
      .options('/api/auth/login')
      .set('Host', 'web-application-security-lab.onrender.com')
      .set('Origin', 'https://web-application-security-lab.onrender.com')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,x-csrf-token');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(
      'https://web-application-security-lab.onrender.com'
    );
    expect(res.headers['access-control-allow-methods']).toContain('POST');
  });
});
