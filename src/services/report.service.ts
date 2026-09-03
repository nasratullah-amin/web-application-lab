import { SecurityReport, ReportFormat, AuditOutcome, SeverityLevel } from '@prisma/client';
import { reportRepository } from '../repositories/report.repository';
import { findingRepository } from '../repositories/finding.repository';
import { projectService } from './project.service';
import { auditRepository } from '../repositories/audit.repository';
import { AuthenticatedUser, PaginatedResult } from '../types';

export interface FormattedSecurityReport extends SecurityReport {
  content?: string;
  findingsCount: number;
}

export function formatReport(report: SecurityReport): FormattedSecurityReport {
  let content: string | undefined = undefined;
  let findingsCount = 0;

  if (report.findingsSummary && typeof report.findingsSummary === 'object') {
    const summary = report.findingsSummary as any;
    if (typeof summary.compiledContent === 'string') {
      content = summary.compiledContent;
    }
    if (summary.counts && typeof summary.counts.total === 'number') {
      findingsCount = summary.counts.total;
    } else if (typeof summary.totalFindings === 'number') {
      findingsCount = summary.totalFindings;
    }
  }

  return {
    ...report,
    content,
    findingsCount,
  };
}

export class ReportService {
  async generateReport(
    user: AuthenticatedUser,
    projectId: string,
    title: string,
    methodology: string,
    format: ReportFormat = ReportFormat.MARKDOWN
  ): Promise<FormattedSecurityReport> {
    const project = await projectService.getProject(user, projectId);
    const { findings } = await findingRepository.listByProject(projectId, undefined, 1, 1000);

    const counts = {
      CRITICAL: 0,
      HIGH: 0,
      MEDIUM: 0,
      LOW: 0,
      INFO: 0,
      total: findings.length,
    };

    for (const f of findings) {
      if (counts[f.severity] !== undefined) {
        counts[f.severity]++;
      }
    }

    const summaryText = `Security assessment report for project "${project.name}". Discovered a total of ${counts.total} findings (${counts.CRITICAL} Critical, ${counts.HIGH} High, ${counts.MEDIUM} Medium, ${counts.LOW} Low, ${counts.INFO} Info).`;

    let compiledContent = '';
    if (format === ReportFormat.MARKDOWN) {
      compiledContent = this.compileMarkdown(project.name, title, methodology, counts, findings);
    } else if (format === ReportFormat.HTML_SUMMARY) {
      compiledContent = this.compileHtml(project.name, title, methodology, counts, findings);
    } else {
      compiledContent = JSON.stringify({ project: project.name, title, methodology, counts, findings }, null, 2);
    }

    const report = await reportRepository.create({
      projectId,
      title,
      summary: summaryText,
      findingsSummary: {
        counts,
        compiledContent,
      },
      methodology,
      format,
      createdById: user.id,
    });

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'report:generate',
      resourceType: 'SecurityReport',
      resourceId: report.id,
      outcome: AuditOutcome.SUCCESS,
      metadata: { format, findingsCount: counts.total },
    });

    return formatReport(report);
  }

  async getReport(user: AuthenticatedUser, reportId: string): Promise<FormattedSecurityReport> {
    const report = await reportRepository.findById(reportId);
    if (!report) {
      throw new Error('REPORT_NOT_FOUND');
    }

    // Verify project access
    await projectService.getProject(user, report.projectId);
    return formatReport(report);
  }

  async listReports(
    user: AuthenticatedUser,
    projectId: string,
    page = 1,
    limit = 25
  ): Promise<PaginatedResult<FormattedSecurityReport>> {
    await projectService.getProject(user, projectId);

    const result = await reportRepository.listByProject(projectId, page, limit);

    return {
      data: result.reports.map(formatReport),
      pagination: {
        total: result.total,
        page,
        limit,
        totalPages: Math.ceil(result.total / limit) || 1,
      },
    };
  }

  async deleteReport(user: AuthenticatedUser, reportId: string): Promise<void> {
    const report = await this.getReport(user, reportId);

    await reportRepository.delete(report.id);

    await auditRepository.log({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'report:delete',
      resourceType: 'SecurityReport',
      resourceId: report.id,
      outcome: AuditOutcome.SUCCESS,
      metadata: {
        projectId: report.projectId,
        title: report.title,
      },
    });
  }

  private compileMarkdown(
    projectName: string,
    title: string,
    methodology: string,
    counts: any,
    findings: any[]
  ): string {
    return `# ${title}
**Target Project**: ${projectName}  
**Date Generated**: ${new Date().toUTCString()}  
**Methodology**: ${methodology}  

---

## Executive Summary
During the security assessment, **${counts.total}** total findings were identified.
- **Critical**: ${counts.CRITICAL}
- **High**: ${counts.HIGH}
- **Medium**: ${counts.MEDIUM}
- **Low**: ${counts.LOW}
- **Informational**: ${counts.INFO}

---

## Detailed Findings

${findings.map((f, i) => `### ${i + 1}. [${f.severity}] ${f.title}
- **WSTG Reference**: ${f.wstgId || 'N/A'}
- **CVSS Score**: ${f.cvssScore !== null ? f.cvssScore : 'N/A'}
- **Status**: ${f.status}
- **Affected URL**: ${f.affectedUrl || 'N/A'}

#### Description
${f.description}

#### Remediation Recommendation
${f.remediation || 'Follow OWASP best practices.'}

#### References
${f.references || 'https://owasp.org/www-project-web-security-testing-guide/'}
`).join('\n\n---\n\n')}
`;
  }

  private compileHtml(
    projectName: string,
    title: string,
    methodology: string,
    counts: any,
    findings: any[]
  ): string {
    return `<div class="security-report-document">
      <h1>${this.escapeHtml(title)}</h1>
      <p><strong>Project:</strong> ${this.escapeHtml(projectName)}</p>
      <p><strong>Date:</strong> ${new Date().toUTCString()}</p>
      <p><strong>Methodology:</strong> ${this.escapeHtml(methodology)}</p>
      <h2>Executive Summary</h2>
      <p>Total Findings: ${counts.total} (Critical: ${counts.CRITICAL}, High: ${counts.HIGH}, Medium: ${counts.MEDIUM}, Low: ${counts.LOW}, Info: ${counts.INFO})</p>
      <h2>Findings List</h2>
      ${findings.map((f) => `
        <div class="finding-block finding-${f.severity.toLowerCase()}">
          <h3>[${f.severity}] ${this.escapeHtml(f.title)}</h3>
          <p><strong>Affected URL:</strong> ${this.escapeHtml(f.affectedUrl || 'N/A')}</p>
          <p>${this.escapeHtml(f.description)}</p>
          <p><strong>Remediation:</strong> ${this.escapeHtml(f.remediation || 'N/A')}</p>
        </div>
      `).join('')}
    </div>`;
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

export const reportService = new ReportService();
