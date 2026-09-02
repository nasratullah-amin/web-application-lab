export interface WstgCategory {
  code: string;
  name: string;
  description: string;
}

export const WSTG_CATEGORIES: Record<string, WstgCategory> = {
  INFO: {
    code: 'WSTG-INFO',
    name: 'Information Gathering',
    description: 'Reconnaissance and analysis of server banners, technology stack, and public resources.',
  },
  CONF: {
    code: 'WSTG-CONF',
    name: 'Configuration and Deployment Management Testing',
    description: 'Testing for misconfigured servers, missing security headers, default files, and TLS configuration.',
  },
  IDNT: {
    code: 'WSTG-IDNT',
    name: 'Identity Management Testing',
    description: 'Testing user registration, account provisioning, and identity harvesting resistance.',
  },
  ATHN: {
    code: 'WSTG-ATHN',
    name: 'Authentication Testing',
    description: 'Testing credentials transmission, brute force protection, lockout, and bypass mechanisms.',
  },
  ATHZ: {
    code: 'WSTG-ATHZ',
    name: 'Authorization Testing',
    description: 'Testing for IDOR, BOLA, directory traversal, and privilege escalation vulnerabilities.',
  },
  SESS: {
    code: 'WSTG-SESS',
    name: 'Session Management Testing',
    description: 'Testing cookie flags (HttpOnly, Secure, SameSite), session fixation, and session expiration.',
  },
  INPV: {
    code: 'WSTG-INPV',
    name: 'Input Validation Testing',
    description: 'Testing for Cross-Site Scripting (XSS), SQL Injection, Cross-Origin Resource Sharing (CORS), and SSRF.',
  },
  ERRH: {
    code: 'WSTG-ERRH',
    name: 'Error Handling',
    description: 'Testing stack trace disclosure and verbose error message leakage.',
  },
  CRYP: {
    code: 'WSTG-CRYP',
    name: 'Cryptography',
    description: 'Testing weak SSL/TLS ciphers, sensitive data in transit, and poor cryptographic storage.',
  },
  BUSL: {
    code: 'WSTG-BUSL',
    name: 'Business Logic Testing',
    description: 'Testing business constraint bypass, race conditions, and workflow tampering.',
  },
  CLNT: {
    code: 'WSTG-CLNT',
    name: 'Client-side Testing',
    description: 'Testing DOM-based vulnerabilities, Clickjacking, and Cross-Window messaging.',
  },
  APIT: {
    code: 'WSTG-APIT',
    name: 'API Testing',
    description: 'Testing RESTful/GraphQL endpoint security, verb tampering, and mass assignment.',
  },
};

export interface WstgEntry {
  wstgId: string;
  name: string;
  category: string;
  objective: string;
  severity: 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  implementedInLab: boolean;
  references: string[];
}

export const WSTG_CATALOG: WstgEntry[] = [
  {
    wstgId: 'WSTG-CONF-07',
    name: 'Testing HTTP Strict Transport Security & Security Headers',
    category: 'Configuration and Deployment Management Testing',
    objective: 'Verify that the web application implements strict security headers including HSTS, CSP, X-Frame-Options, X-Content-Type-Options, and Referrer-Policy.',
    severity: 'MEDIUM',
    implementedInLab: true,
    references: [
      'https://owasp.org/www-project-web-security-testing-guide/v42/4-Web_Application_Security_Testing/02-Configuration_and_Deployment_Management_Testing/07-Test_HTTP_Strict_Transport_Security',
    ],
  },
  {
    wstgId: 'WSTG-INFO-02',
    name: 'Fingerprinting Web Server',
    category: 'Information Gathering',
    objective: 'Detect server banners, X-Powered-By, and framework disclosure headers that assist attackers in vulnerability targeting.',
    severity: 'LOW',
    implementedInLab: true,
    references: [
      'https://owasp.org/www-project-web-security-testing-guide/v42/4-Web_Application_Security_Testing/01-Information_Gathering/02-Fingerprint_Web_Server',
    ],
  },
  {
    wstgId: 'WSTG-CONF-05',
    name: 'Enumerate Infrastructure and Administrative Interfaces',
    category: 'Configuration and Deployment Management Testing',
    objective: 'Probe for publicly reachable configuration files, environment files (.env), version control metadata (.git/HEAD), and administrative endpoints.',
    severity: 'HIGH',
    implementedInLab: true,
    references: [
      'https://owasp.org/www-project-web-security-testing-guide/v42/4-Web_Application_Security_Testing/02-Configuration_and_Deployment_Management_Testing/05-Enumerate_Infrastructure_and_Administrative_Interfaces',
    ],
  },
  {
    wstgId: 'WSTG-SESS-02',
    name: 'Testing for Cookies Attributes',
    category: 'Session Management Testing',
    objective: 'Audit Set-Cookie headers for missing HttpOnly, Secure, and SameSite attributes.',
    severity: 'MEDIUM',
    implementedInLab: true,
    references: [
      'https://owasp.org/www-project-web-security-testing-guide/v42/4-Web_Application_Security_Testing/06-Session_Management_Testing/02-Testing_for_Cookies_Attributes',
    ],
  },
  {
    wstgId: 'WSTG-APIT-01',
    name: 'Testing API Security and HTTP Methods',
    category: 'API Testing',
    objective: 'Identify dangerous or unnecessary HTTP verbs (OPTIONS, TRACE, DEBUG) enabled on the target server.',
    severity: 'LOW',
    implementedInLab: true,
    references: [
      'https://owasp.org/www-project-web-security-testing-guide/v42/4-Web_Application_Security_Testing/11-API_Testing/01-Testing_API_Security',
    ],
  },
  {
    wstgId: 'WSTG-CONF-08',
    name: 'Testing for Cross Origin Resource Sharing (CORS)',
    category: 'Configuration and Deployment Management Testing',
    objective: 'Determine if CORS configuration allows arbitrary origins to read private authenticated response data.',
    severity: 'HIGH',
    implementedInLab: true,
    references: [
      'https://owasp.org/www-project-web-security-testing-guide/v42/4-Web_Application_Security_Testing/02-Configuration_and_Deployment_Management_Testing/08-Testing_RIA_Cross_Domain_Policy',
    ],
  },
];

export function getWstgDetails(wstgId: string): WstgEntry | undefined {
  if (wstgId === 'WSTG-INPV-05') {
    return WSTG_CATALOG.find((entry) => entry.wstgId === 'WSTG-CONF-08');
  }
  return WSTG_CATALOG.find((entry) => entry.wstgId === wstgId);
}
