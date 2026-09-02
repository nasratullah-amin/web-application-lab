import { SecurityTestFindingDraft, SecurityEvidence } from '../../types';
import { SeverityLevel, ConfidenceLevel } from '@prisma/client';
import { env } from '../../config/env';

export async function runHstsAndHeadersTest(
  targetUrl: string
): Promise<{ findings: SecurityTestFindingDraft[]; log: string[] }> {
  const findings: SecurityTestFindingDraft[] = [];
  const log: string[] = [`[WSTG-CONF-07] Initiating passive security headers inspection against ${targetUrl}`];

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

    log.push(`[WSTG-CONF-07] Received response status ${res.status}`);

    const headers: Record<string, string> = {};
    res.headers.forEach((val, key) => {
      headers[key.toLowerCase()] = val;
    });

    const isHttps = targetUrl.startsWith('https://');

    // 1. Check Strict-Transport-Security (HSTS)
    if (isHttps && !headers['strict-transport-security']) {
      findings.push({
        title: 'Missing HTTP Strict Transport Security (HSTS) Header',
        description:
          'The application is served over HTTPS but does not transmit a Strict-Transport-Security header, leaving users vulnerable to SSL-stripping and man-in-the-middle downgrade attacks.',
        severity: SeverityLevel.MEDIUM,
        confidence: ConfidenceLevel.CERTAIN,
        cvssScore: 5.3,
        wstgId: 'WSTG-CONF-07',
        affectedUrl: targetUrl,
        evidence: {
          timestamp: new Date().toISOString(),
          probeType: 'PASSIVE_HEADER_INSPECTION',
          request: { method: 'GET', url: targetUrl },
          response: { statusCode: res.status, headers },
          details: 'Strict-Transport-Security header was absent from the server response.',
          indicators: ['strict-transport-security: NOT_PRESENT'],
        },
        remediation:
          'Configure HSTS on the web server with a minimum max-age of 31536000 seconds (1 year) and consider including includeSubDomains and preload.',
        references:
          'https://owasp.org/www-project-web-security-testing-guide/v42/4-Web_Application_Security_Testing/02-Configuration_and_Deployment_Management_Testing/07-Test_HTTP_Strict_Transport_Security',
      });
      log.push('[WSTG-CONF-07] Finding identified: Missing HSTS header');
    }

    // 2. Check Content-Security-Policy
    if (!headers['content-security-policy']) {
      findings.push({
        title: 'Missing Content-Security-Policy (CSP) Header',
        description:
          'The server response does not define a Content-Security-Policy header, reducing defense-in-depth against Cross-Site Scripting (XSS) and unauthorized resource injection.',
        severity: SeverityLevel.MEDIUM,
        confidence: ConfidenceLevel.CERTAIN,
        cvssScore: 6.1,
        wstgId: 'WSTG-CONF-07',
        affectedUrl: targetUrl,
        evidence: {
          timestamp: new Date().toISOString(),
          probeType: 'PASSIVE_HEADER_INSPECTION',
          request: { method: 'GET', url: targetUrl },
          response: { statusCode: res.status, headers },
          details: 'Content-Security-Policy header was absent from the response.',
          indicators: ['content-security-policy: NOT_PRESENT'],
        },
        remediation:
          'Implement a restrictive Content-Security-Policy directive restricting script-src, object-src, and default-src.',
        references: 'https://cheatsheetseries.owasp.org/cheatsheets/Content_Security_Policy_Cheat_Sheet.html',
      });
      log.push('[WSTG-CONF-07] Finding identified: Missing Content-Security-Policy header');
    }

    // 3. Check X-Content-Type-Options
    if (!headers['x-content-type-options'] || headers['x-content-type-options'].toLowerCase() !== 'nosniff') {
      findings.push({
        title: 'Missing or Incomplete X-Content-Type-Options Header',
        description:
          'The X-Content-Type-Options header is either missing or not set to "nosniff", potentially allowing browsers to MIME-sniff response bodies into executable content.',
        severity: SeverityLevel.LOW,
        confidence: ConfidenceLevel.CERTAIN,
        cvssScore: 3.7,
        wstgId: 'WSTG-CONF-07',
        affectedUrl: targetUrl,
        evidence: {
          timestamp: new Date().toISOString(),
          probeType: 'PASSIVE_HEADER_INSPECTION',
          request: { method: 'GET', url: targetUrl },
          response: { statusCode: res.status, headers },
          details: 'X-Content-Type-Options was not set to "nosniff".',
          indicators: [`x-content-type-options: ${headers['x-content-type-options'] || 'NOT_PRESENT'}`],
        },
        remediation: 'Add "X-Content-Type-Options: nosniff" to all HTTP responses.',
        references: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Content-Type-Options',
      });
      log.push('[WSTG-CONF-07] Finding identified: Missing X-Content-Type-Options');
    }

    // 4. Check X-Frame-Options or CSP frame-ancestors
    if (!headers['x-frame-options'] && !headers['content-security-policy']?.includes('frame-ancestors')) {
      findings.push({
        title: 'Missing Anti-Clickjacking Frame Protection',
        description:
          'Neither X-Frame-Options (DENY/SAMEORIGIN) nor CSP frame-ancestors is present, exposing the page to framing and clickjacking attacks.',
        severity: SeverityLevel.MEDIUM,
        confidence: ConfidenceLevel.CERTAIN,
        cvssScore: 4.3,
        wstgId: 'WSTG-CONF-07',
        affectedUrl: targetUrl,
        evidence: {
          timestamp: new Date().toISOString(),
          probeType: 'PASSIVE_HEADER_INSPECTION',
          request: { method: 'GET', url: targetUrl },
          response: { statusCode: res.status, headers },
          details: 'Neither X-Frame-Options nor frame-ancestors was found.',
          indicators: ['x-frame-options: NOT_PRESENT'],
        },
        remediation: 'Configure "X-Frame-Options: DENY" or "Content-Security-Policy: frame-ancestors \'none\'".',
        references: 'https://owasp.org/www-community/attacks/Clickjacking',
      });
      log.push('[WSTG-CONF-07] Finding identified: Missing Anti-Clickjacking protection');
    }

    log.push(`[WSTG-CONF-07] Inspection complete. ${findings.length} findings discovered.`);
    return { findings, log };
  } catch (err: any) {
    clearTimeout(timer);
    log.push(`[WSTG-CONF-07] Execution error: ${err.message || 'Request failed'}`);
    return { findings, log };
  }
}
