import { SecurityTestFindingDraft } from '../../types';
import { SeverityLevel, ConfidenceLevel } from '@prisma/client';
import { env } from '../../config/env';

export async function runHttpMethodsTest(
  targetUrl: string
): Promise<{ findings: SecurityTestFindingDraft[]; log: string[] }> {
  const findings: SecurityTestFindingDraft[] = [];
  const log: string[] = [`[WSTG-APIT-01] Testing HTTP verbs against ${targetUrl}`];

  // Test OPTIONS verb
  const optController = new AbortController();
  const optTimer = setTimeout(() => optController.abort(), env.SECURITY_ENGINE_TIMEOUT_MS);

  try {
    const optRes = await fetch(targetUrl, {
      method: 'OPTIONS',
      signal: optController.signal,
      headers: {
        'User-Agent': 'WebAppSecLab-Auditor/1.0 (Authorized Security Research Engine)',
      },
    });
    clearTimeout(optTimer);

    const allowHeader = optRes.headers.get('allow');
    log.push(`[WSTG-APIT-01] OPTIONS response: status ${optRes.status}, Allow: ${allowHeader || 'none'}`);

    if (allowHeader && allowHeader.toUpperCase().includes('TRACE')) {
      findings.push({
        title: 'Dangerous HTTP TRACE Method Enabled',
        description:
          'The web server reports support for the HTTP TRACE method in its Allow header. TRACE can be abused for Cross-Site Tracing (XST) attacks to steal HttpOnly credentials.',
        severity: SeverityLevel.MEDIUM,
        confidence: ConfidenceLevel.CERTAIN,
        cvssScore: 5.3,
        wstgId: 'WSTG-APIT-01',
        affectedUrl: targetUrl,
        evidence: {
          timestamp: new Date().toISOString(),
          probeType: 'HTTP_VERB_OPTIONS',
          request: { method: 'OPTIONS', url: targetUrl },
          response: { statusCode: optRes.status, headers: { allow: allowHeader } },
          details: 'TRACE method discovered in Allow header.',
          indicators: [`Allow: ${allowHeader}`],
        },
        remediation: 'Disable HTTP TRACE/TRACK methods in the web server / reverse proxy configuration.',
        references:
          'https://owasp.org/www-project-web-security-testing-guide/v42/4-Web_Application_Security_Testing/11-API_Testing/01-Testing_API_Security',
      });
      log.push('[WSTG-APIT-01] Finding: HTTP TRACE method enabled');
    }
  } catch (err: any) {
    clearTimeout(optTimer);
    log.push(`[WSTG-APIT-01] OPTIONS probe error: ${err.message || 'Timeout'}`);
  }

  // Test direct TRACE probe
  const traceController = new AbortController();
  const traceTimer = setTimeout(() => traceController.abort(), env.SECURITY_ENGINE_TIMEOUT_MS);

  try {
    const traceRes = await fetch(targetUrl, {
      method: 'TRACE',
      signal: traceController.signal,
      headers: {
        'User-Agent': 'WebAppSecLab-Auditor/1.0 (Authorized Security Research Engine)',
        'X-Lab-Trace-Probe': 'SecurityVerificationToken',
      },
    });
    clearTimeout(traceTimer);

    if (traceRes.status === 200) {
      const text = await traceRes.text();
      if (text.includes('X-Lab-Trace-Probe')) {
        findings.push({
          title: 'Active HTTP TRACE Echo Vulnerability',
          description:
            'The web server responded with HTTP 200 and echoed the probe headers back in the response body, confirming active Cross-Site Tracing (XST).',
          severity: SeverityLevel.HIGH,
          confidence: ConfidenceLevel.CERTAIN,
          cvssScore: 6.5,
          wstgId: 'WSTG-APIT-01',
          affectedUrl: targetUrl,
          evidence: {
            timestamp: new Date().toISOString(),
            probeType: 'HTTP_VERB_TRACE',
            request: { method: 'TRACE', url: targetUrl },
            response: { statusCode: 200, bodySnippet: text.slice(0, 200) },
            details: 'Request headers reflected in response body.',
            indicators: ['Reflected X-Lab-Trace-Probe in body'],
          },
          remediation: 'Disable TRACE support on all web server virtual hosts.',
          references: 'https://owasp.org/www-community/attacks/Cross_Site_Tracing',
        });
        log.push('[WSTG-APIT-01] Finding: Active TRACE echo vulnerability');
      }
    }
  } catch (err: any) {
    clearTimeout(traceTimer);
    log.push(`[WSTG-APIT-01] TRACE probe error: ${err.message || 'Timeout'}`);
  }

  log.push(`[WSTG-APIT-01] HTTP methods test completed. ${findings.length} findings.`);
  return { findings, log };
}
