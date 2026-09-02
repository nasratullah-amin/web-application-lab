import { SecurityTestFindingDraft } from '../../types';
import { SeverityLevel, ConfidenceLevel } from '@prisma/client';
import { env } from '../../config/env';

export async function runCookieSecurityTest(
  targetUrl: string
): Promise<{ findings: SecurityTestFindingDraft[]; log: string[] }> {
  const findings: SecurityTestFindingDraft[] = [];
  const log: string[] = [`[WSTG-SESS-02] Initiating cookie security flags audit against ${targetUrl}`];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.SECURITY_ENGINE_TIMEOUT_MS);

  try {
    const res = await fetch(targetUrl, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent': 'WebAppSecLab-Auditor/1.0 (Authorized Security Research Engine)',
      },
    });
    clearTimeout(timer);

    const rawCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
    if (rawCookies.length === 0) {
      const setCookie = res.headers.get('set-cookie');
      if (setCookie) rawCookies.push(setCookie);
    }

    log.push(`[WSTG-SESS-02] Discovered ${rawCookies.length} Set-Cookie header(s)`);

    for (const cookieStr of rawCookies) {
      const parts = cookieStr.split(';').map((s) => s.trim());
      const nameVal = parts[0] || 'unknown';
      const cookieName = nameVal.split('=')[0];

      const lowerParts = parts.map((p) => p.toLowerCase());
      const hasHttpOnly = lowerParts.some((p) => p === 'httponly');
      const hasSecure = lowerParts.some((p) => p === 'secure');
      const hasSameSite = lowerParts.some((p) => p.startsWith('samesite='));

      // Flag missing HttpOnly
      if (!hasHttpOnly) {
        findings.push({
          title: `Cookie Missing HttpOnly Flag (${cookieName})`,
          description: `The cookie "${cookieName}" was set without the HttpOnly attribute, allowing client-side scripts to read it and elevating the severity of XSS vulnerabilities.`,
          severity: SeverityLevel.MEDIUM,
          confidence: ConfidenceLevel.CERTAIN,
          cvssScore: 5.3,
          wstgId: 'WSTG-SESS-02',
          affectedUrl: targetUrl,
          evidence: {
            timestamp: new Date().toISOString(),
            probeType: 'COOKIE_AUDIT',
            request: { method: 'GET', url: targetUrl },
            response: { statusCode: res.status, headers: { 'set-cookie': cookieStr } },
            details: `Cookie "${cookieName}" missing HttpOnly.`,
            indicators: [`Raw Cookie: ${cookieStr}`],
          },
          remediation: `Set the HttpOnly flag on "${cookieName}" during Set-Cookie response emission.`,
          references:
            'https://owasp.org/www-project-web-security-testing-guide/v42/4-Web_Application_Security_Testing/06-Session_Management_Testing/02-Testing_for_Cookies_Attributes',
        });
        log.push(`[WSTG-SESS-02] Finding: Cookie ${cookieName} missing HttpOnly`);
      }

      // Flag missing Secure on HTTPS
      if (targetUrl.startsWith('https://') && !hasSecure) {
        findings.push({
          title: `Cookie Missing Secure Flag over HTTPS (${cookieName})`,
          description: `The cookie "${cookieName}" was set without the Secure attribute over an HTTPS connection, enabling plaintext transmission over unencrypted HTTP requests.`,
          severity: SeverityLevel.MEDIUM,
          confidence: ConfidenceLevel.CERTAIN,
          cvssScore: 5.3,
          wstgId: 'WSTG-SESS-02',
          affectedUrl: targetUrl,
          evidence: {
            timestamp: new Date().toISOString(),
            probeType: 'COOKIE_AUDIT',
            request: { method: 'GET', url: targetUrl },
            response: { statusCode: res.status, headers: { 'set-cookie': cookieStr } },
            details: `Cookie "${cookieName}" missing Secure flag.`,
            indicators: [`Raw Cookie: ${cookieStr}`],
          },
          remediation: `Ensure all cookies set over HTTPS include the Secure directive.`,
          references: 'https://owasp.org/www-community/controls/SecureCookieAttribute',
        });
        log.push(`[WSTG-SESS-02] Finding: Cookie ${cookieName} missing Secure flag`);
      }

      // Flag missing SameSite
      if (!hasSameSite) {
        findings.push({
          title: `Cookie Missing SameSite Attribute (${cookieName})`,
          description: `The cookie "${cookieName}" does not specify a SameSite attribute (Lax or Strict), exposing it to cross-site request forgery transmission.`,
          severity: SeverityLevel.LOW,
          confidence: ConfidenceLevel.CERTAIN,
          cvssScore: 4.3,
          wstgId: 'WSTG-SESS-02',
          affectedUrl: targetUrl,
          evidence: {
            timestamp: new Date().toISOString(),
            probeType: 'COOKIE_AUDIT',
            request: { method: 'GET', url: targetUrl },
            response: { statusCode: res.status, headers: { 'set-cookie': cookieStr } },
            details: `Cookie "${cookieName}" missing SameSite attribute.`,
            indicators: [`Raw Cookie: ${cookieStr}`],
          },
          remediation: `Configure "SameSite=Lax" or "SameSite=Strict" on cookie "${cookieName}".`,
          references: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie/SameSite',
        });
        log.push(`[WSTG-SESS-02] Finding: Cookie ${cookieName} missing SameSite`);
      }
    }

    log.push(`[WSTG-SESS-02] Cookie audit completed. ${findings.length} findings.`);
    return { findings, log };
  } catch (err: any) {
    clearTimeout(timer);
    log.push(`[WSTG-SESS-02] Cookie test failed: ${err.message || 'Request failed'}`);
    return { findings, log };
  }
}
