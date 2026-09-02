import { describe, it, expect } from 'vitest';
import { SsrfGuard } from '../src/security/ssrf-guard';

describe('SSRF Defense Engine', () => {
  it('blocks loopback IP addresses (127.0.0.1)', async () => {
    const result = await SsrfGuard.validateUrl('http://127.0.0.1/admin');
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/prohibited/i);
  });

  it('blocks private IPv4 RFC 1918 addresses', async () => {
    const classA = await SsrfGuard.validateUrl('http://10.0.0.1/internal-api');
    expect(classA.valid).toBe(false);

    const classB = await SsrfGuard.validateUrl('http://172.16.1.5:80/data');
    expect(classB.valid).toBe(false);

    const classC = await SsrfGuard.validateUrl('http://192.168.1.1/router');
    expect(classC.valid).toBe(false);
  });

  it('blocks cloud metadata endpoint (169.254.169.254)', async () => {
    const awsMetadata = await SsrfGuard.validateUrl('http://169.254.169.254/latest/meta-data/');
    expect(awsMetadata.valid).toBe(false);

    const gcpMetadata = await SsrfGuard.validateUrl('http://metadata.google.internal/computeMetadata/v1/');
    expect(gcpMetadata.valid).toBe(false);
  });

  it('blocks dangerous or unsupported URI schemes', async () => {
    const ftp = await SsrfGuard.validateUrl('ftp://example.com/file.txt');
    expect(ftp.valid).toBe(false);

    const gopher = await SsrfGuard.validateUrl('gopher://example.com');
    expect(gopher.valid).toBe(false);

    const fileScheme = await SsrfGuard.validateUrl('file:///etc/passwd');
    expect(fileScheme.valid).toBe(false);
  });

  it('blocks unauthorized testing ports (e.g. SSH 22, SMTP 25, MySQL 3306)', async () => {
    const ssh = await SsrfGuard.validateUrl('http://example.com:22');
    expect(ssh.valid).toBe(false);
    expect(ssh.reason).toMatch(/not in the allowed outbound testing port list/i);

    const dbPort = await SsrfGuard.validateUrl('http://example.com:3306');
    expect(dbPort.valid).toBe(false);
  });

  it('allows safe public target domains on standard web ports', async () => {
    const publicTarget = await SsrfGuard.validateUrl('https://example.com');
    expect(publicTarget.valid).toBe(true);
    expect(publicTarget.parsedUrl?.hostname).toBe('example.com');
  });

  it('blocks IPv6 loopback [::1] and unique local/link-local IPv6 addresses', async () => {
    const loopback = await SsrfGuard.validateUrl('http://[::1]/secret');
    expect(loopback.valid).toBe(false);

    const linkLocal = await SsrfGuard.validateUrl('http://[fe80::1ff:fe23:4567:890a]/');
    expect(linkLocal.valid).toBe(false);

    const uniqueLocal = await SsrfGuard.validateUrl('http://[fc00::1]/admin');
    expect(uniqueLocal.valid).toBe(false);
  });

  it('blocks dangerous protocols such as dict:// and ldap://', async () => {
    const dict = await SsrfGuard.validateUrl('dict://127.0.0.1:11211/stat');
    expect(dict.valid).toBe(false);

    const ldap = await SsrfGuard.validateUrl('ldap://127.0.0.1:389/dc=example');
    expect(ldap.valid).toBe(false);
  });
});
