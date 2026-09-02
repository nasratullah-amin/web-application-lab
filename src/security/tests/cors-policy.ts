import { SecurityTestFindingDraft } from '../../types';
import { SeverityLevel, ConfidenceLevel } from '@prisma/client';
import { env } from '../../config/env';

export async function runCorsPolicyTest(
  targetUrl: string
): Promise<{ findings: SecurityTestFindingDraft[]; log: string[] }> {
  const findings: SecurityTestFindingDraft[] = [];
  const log: string[] = [`[WSTG-CONF-08] Initiating CORS misconfiguration evaluation against ${targetUrl}`];

  const testOrigins = ['https://evil-attacker.example.com', 'null'];

  for (const origin of testOrigins) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.SECURITY_ENGINE_TIMEOUT_MS);

    try {
      const res = await fetch(targetUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'Origin': origin,
          'User-Agent': 'WebAppSecLab-Auditor/1.0 (Authorized Security Research Engine)',
        },
      });
      clearTimeout(timer);

      const acao = res.headers.get('access-control-allow-origin');
      const acac = res.headers.get('access-control-allow-credentials');

      log.push(`[WSTG-CONF-08] Origin "${origin}": ACAO="${acao || 'none'}", ACAC="${acac || 'none'}"`);

      // 1. Insecure Arbitrary Origin Reflection + Allow Credentials
      if (acao === origin && acac?.toLowerCase() === 'true') {
        findings.push({
          title: `Permissive CORS Policy with Credentials Reflection (${origin})`,
          description: `The application dynamically reflects untrusted origin "${origin}" in Access-Control-Allow-Origin while setting Access-Control-Allow-Credentials: true, permitting unauthorized websites to execute authenticated cross-origin reads.`,
          severity: SeverityLevel.HIGH,
          confidence: ConfidenceLevel.CERTAIN,
          cvssScore: 8.1,
          wstgId: 'WSTG-CONF-08',
          affectedUrl: targetUrl,
          evidence: {
            timestamp: new Date().toISOString(),
            probeType: 'CORS_REFLECTION',
            request: { method: 'GET', url: targetUrl, headers: { Origin: origin } },
            response: {
              statusCode: res.status,
              headers: {
                'access-control-allow-origin': acao,
                'access-control-allow-credentials': acac,
              },
            },
            details: `Origin "${origin}" reflected with credentials allowed.`,
            indicators: [
              `access-control-allow-origin: ${acao}`,
              `access-control-allow-credentials: ${acac}`,
            ],
          },
          remediation:
            'Implement a strict server-side whitelist of approved origins. Never reflect arbitrary request Origin headers when Access-Control-Allow-Credentials is true.',
          references:
            'https://owasp.org/www-project-web-security-testing-guide/v42/4-Web_Application_Security_Testing/02-Configuration_and_Deployment_Management_Testing/08-Testing_RIA_Cross_Domain_Policy',
        });
        log.push(`[WSTG-CONF-08] Finding: Arbitrary origin reflected with credentials (${origin})`);
      }

      // 2. Null origin reflection with credentials
      if (origin === 'null' && acao === 'null' && acac?.toLowerCase() === 'true') {
        findings.push({
          title: 'CORS "null" Origin Allowed with Credentials',
          description:
            'The target accepts the "null" origin with credentials enabled. Sandboxed iframes and local HTML files run with the null origin and can exploit this policy.',
          severity: SeverityLevel.HIGH,
          confidence: ConfidenceLevel.CERTAIN,
          cvssScore: 7.5,
          wstgId: 'WSTG-CONF-08',
          affectedUrl: targetUrl,
          evidence: {
            timestamp: new Date().toISOString(),
            probeType: 'CORS_NULL_ORIGIN',
            request: { method: 'GET', url: targetUrl, headers: { Origin: 'null' } },
            response: {
              statusCode: res.status,
              headers: {
                'access-control-allow-origin': acao,
                'access-control-allow-credentials': acac,
              },
            },
            details: 'null origin reflected with credentials enabled.',
            indicators: ['access-control-allow-origin: null', 'access-control-allow-credentials: true'],
          },
          remediation: 'Do not allow the "null" origin in CORS headers.',
          references: 'https://portswigger.net/web-security/cors',
        });
        log.push('[WSTG-CONF-08] Finding: null origin allowed with credentials');
      }
    } catch (err: any) {
      clearTimeout(timer);
      log.push(`[WSTG-CONF-08] CORS test error for origin ${origin}: ${err.message || 'Timeout'}`);
    }
  }

  log.push(`[WSTG-CONF-08] CORS test completed. ${findings.length} findings.`);
  return { findings, log };
}
