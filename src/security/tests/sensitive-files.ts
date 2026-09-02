import { SecurityTestFindingDraft } from '../../types';
import { SeverityLevel, ConfidenceLevel } from '@prisma/client';
import { env } from '../../config/env';

export async function runSensitiveFilesProbe(
  targetUrl: string
): Promise<{ findings: SecurityTestFindingDraft[]; log: string[] }> {
  const findings: SecurityTestFindingDraft[] = [];
  const log: string[] = [`[WSTG-CONF-05] Initiating sensitive path probe against ${targetUrl}`];

  const base = targetUrl.replace(/\/+$/, '');

  const probes = [
    {
      path: '/.env',
      indicator: /([A-Z0-9_]+=[^\r\n]+)/,
      title: 'Publicly Reachable Environment Configuration File (/.env)',
      description: 'The server responded with HTTP 200 and key-value configuration syntax at /.env, indicating potential leakage of production credentials or secrets.',
      severity: SeverityLevel.CRITICAL,
      cvssScore: 9.8,
    },
    {
      path: '/.git/HEAD',
      indicator: /ref:\s*refs\/heads\//,
      title: 'Exposed Git Repository Metadata (/.git/HEAD)',
      description: 'The server exposed version control metadata at /.git/HEAD. Attackers can clone the entire repository source code history.',
      severity: SeverityLevel.HIGH,
      cvssScore: 7.5,
    },
    {
      path: '/robots.txt',
      indicator: /(User-agent:|Disallow:)/i,
      title: 'Robots.txt Information Disclosure',
      description: 'A robots.txt file was discovered that exposes hidden directories or sensitive internal endpoints.',
      severity: SeverityLevel.INFO,
      cvssScore: 2.0,
    },
  ];

  for (const p of probes) {
    const probeUrl = `${base}${p.path}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.SECURITY_ENGINE_TIMEOUT_MS);

    try {
      const res = await fetch(probeUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'User-Agent': 'WebAppSecLab-Auditor/1.0 (Authorized Security Research Engine)',
        },
      });
      clearTimeout(timer);

      if (res.status === 200) {
        const text = await res.text();
        const snippet = text.slice(0, 300);

        if (p.indicator.test(text)) {
          findings.push({
            title: p.title,
            description: p.description,
            severity: p.severity,
            confidence: ConfidenceLevel.CERTAIN,
            cvssScore: p.cvssScore,
            wstgId: 'WSTG-CONF-05',
            affectedUrl: probeUrl,
            evidence: {
              timestamp: new Date().toISOString(),
              probeType: 'SENSITIVE_PATH_PROBE',
              request: { method: 'GET', url: probeUrl },
              response: { statusCode: 200, bodySnippet: snippet },
              details: `Path ${p.path} returned status 200 with signature match.`,
              indicators: [`Status: 200`, `Match: ${p.path}`],
            },
            remediation: `Deny web server access to "${p.path}" and all hidden dotfiles/directories in server configuration.`,
            references:
              'https://owasp.org/www-project-web-security-testing-guide/v42/4-Web_Application_Security_Testing/02-Configuration_and_Deployment_Management_Testing/05-Enumerate_Infrastructure_and_Administrative_Interfaces',
          });
          log.push(`[WSTG-CONF-05] Discovered sensitive path: ${p.path} (Status 200)`);
        }
      }
    } catch (err: any) {
      clearTimeout(timer);
      log.push(`[WSTG-CONF-05] Path ${p.path} request error: ${err.message || 'Timeout'}`);
    }
  }

  log.push(`[WSTG-CONF-05] Sensitive path probes completed. ${findings.length} findings.`);
  return { findings, log };
}
