import { SecurityTestFindingDraft } from '../../types';
import { SeverityLevel, ConfidenceLevel } from '@prisma/client';
import { env } from '../../config/env';

export async function runFingerprintTest(
  targetUrl: string
): Promise<{ findings: SecurityTestFindingDraft[]; log: string[] }> {
  const findings: SecurityTestFindingDraft[] = [];
  const log: string[] = [`[WSTG-INFO-02] Initiating web server fingerprinting probe against ${targetUrl}`];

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

    const headers: Record<string, string> = {};
    res.headers.forEach((val, key) => {
      headers[key.toLowerCase()] = val;
    });

    const leakHeaders = [
      'server',
      'x-powered-by',
      'x-aspnet-version',
      'x-aspnetmvc-version',
      'x-generator',
      'x-runtime',
    ];

    for (const h of leakHeaders) {
      if (headers[h]) {
        const val = headers[h];
        // If version number is disclosed
        const hasVersion = /\d+\.\d+/.test(val);
        findings.push({
          title: `Server Technology Banner Disclosure (${h}: ${val})`,
          description: `The web server response exposes underlying software metadata via the "${h}" header ("${val}"). Detailed banner disclosure assists adversaries in tailoring version-specific exploits.`,
          severity: hasVersion ? SeverityLevel.LOW : SeverityLevel.INFO,
          confidence: ConfidenceLevel.CERTAIN,
          cvssScore: hasVersion ? 3.1 : 2.0,
          wstgId: 'WSTG-INFO-02',
          affectedUrl: targetUrl,
          evidence: {
            timestamp: new Date().toISOString(),
            probeType: 'BANNER_DISCLOSURE',
            request: { method: 'GET', url: targetUrl },
            response: { statusCode: res.status, headers: { [h]: val } },
            details: `Disclosed header: ${h}: ${val}`,
            indicators: [`${h}: ${val}`],
          },
          remediation: `Configure web server / application gateway to strip or suppress the "${h}" header in production responses.`,
          references:
            'https://owasp.org/www-project-web-security-testing-guide/v42/4-Web_Application_Security_Testing/01-Information_Gathering/02-Fingerprint_Web_Server',
        });
        log.push(`[WSTG-INFO-02] Discovered technology banner: ${h}: ${val}`);
      }
    }

    log.push(`[WSTG-INFO-02] Fingerprinting completed. ${findings.length} disclosures found.`);
    return { findings, log };
  } catch (err: any) {
    clearTimeout(timer);
    log.push(`[WSTG-INFO-02] Probe failed: ${err.message || 'Request failed'}`);
    return { findings, log };
  }
}
