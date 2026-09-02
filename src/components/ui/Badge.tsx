import React from 'react';
import { SeverityLevel, FindingStatus, AuthorizationStatus, TestRunStatus, AuditOutcome, UserRole, ProjectStatus } from '../../types/frontend';
import {
  getSeverityClasses,
  getAuthorizationClasses,
  getStatusClasses,
  getRoleBadgeClasses,
} from '../../lib/formatting';
import { ShieldCheck, ShieldAlert, Clock, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

export function SeverityBadge({ severity }: { severity: SeverityLevel }) {
  const styles = getSeverityClasses(severity);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold rounded border ${styles.bg} ${styles.text} ${styles.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${styles.dot}`} aria-hidden="true" />
      {severity}
    </span>
  );
}

export function AuthorizationBadge({ status }: { status: AuthorizationStatus }) {
  const styles = getAuthorizationClasses(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded border ${styles.bg} ${styles.text} ${styles.border}`}
    >
      {status === 'AUTHORIZED' && <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
      {status === 'PENDING' && <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}
      {status === 'REVOKED' && <ShieldAlert className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />}
      {styles.label}
    </span>
  );
}

export function StatusBadge({ status }: { status?: FindingStatus | TestRunStatus | AuditOutcome | ProjectStatus | string }) {
  const safeStatus = (status || 'OPEN') as FindingStatus | TestRunStatus | AuditOutcome | ProjectStatus;
  const styles = getStatusClasses(safeStatus);
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded border ${styles.bg} ${styles.text} ${styles.border}`}
    >
      {(status === 'COMPLETED' || status === 'SUCCESS' || status === 'RESOLVED') && (
        <CheckCircle className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
      )}
      {(status === 'FAILED' || status === 'DENIED' || status === 'BLOCKED') && (
        <XCircle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
      )}
      {(status === 'RUNNING' || status === 'IN_PROGRESS' || status === 'QUEUED') && (
        <Clock className="w-3 h-3 animate-spin text-sky-600 dark:text-sky-400" />
      )}
      {status || '—'}
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole | string }) {
  const styles = getRoleBadgeClasses(role);
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded border uppercase tracking-wider ${styles.bg} ${styles.text} ${styles.border}`}
    >
      {role}
    </span>
  );
}
