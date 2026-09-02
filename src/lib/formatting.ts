import { SeverityLevel, FindingStatus, AuthorizationStatus, TestRunStatus, AuditOutcome, UserRole, ProjectStatus } from '../types/frontend';

export function formatDate(dateString?: string | null): string {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return '—';
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(d);
  } catch {
    return dateString;
  }
}

export function formatRelativeTime(dateString?: string | null): string {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    const now = Date.now();
    const diff = Math.floor((now - d.getTime()) / 1000);

    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  } catch {
    return dateString;
  }
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export function formatDuration(ms?: number | null): string {
  if (ms == null) return '—';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function getSeverityClasses(severity: SeverityLevel): {
  bg: string;
  text: string;
  border: string;
  dot: string;
} {
  switch (severity) {
    case 'CRITICAL':
      return {
        bg: 'bg-red-950/40 dark:bg-red-950/60',
        text: 'text-red-600 dark:text-red-400',
        border: 'border-red-600/40 dark:border-red-500/50',
        dot: 'bg-red-600',
      };
    case 'HIGH':
      return {
        bg: 'bg-orange-950/40 dark:bg-orange-950/60',
        text: 'text-orange-600 dark:text-orange-400',
        border: 'border-orange-600/40 dark:border-orange-500/50',
        dot: 'bg-orange-500',
      };
    case 'MEDIUM':
      return {
        bg: 'bg-amber-950/40 dark:bg-amber-950/60',
        text: 'text-amber-600 dark:text-amber-400',
        border: 'border-amber-600/40 dark:border-amber-500/50',
        dot: 'bg-amber-500',
      };
    case 'LOW':
      return {
        bg: 'bg-blue-950/40 dark:bg-blue-950/60',
        text: 'text-blue-600 dark:text-blue-400',
        border: 'border-blue-600/40 dark:border-blue-500/50',
        dot: 'bg-blue-500',
      };
    case 'INFORMATIONAL':
    default:
      return {
        bg: 'bg-slate-800/30 dark:bg-slate-800/60',
        text: 'text-slate-600 dark:text-slate-400',
        border: 'border-slate-600/30 dark:border-slate-700/50',
        dot: 'bg-slate-400',
      };
  }
}

export function getAuthorizationClasses(status: AuthorizationStatus): {
  bg: string;
  text: string;
  border: string;
  label: string;
} {
  switch (status) {
    case 'AUTHORIZED':
      return {
        bg: 'bg-emerald-950/40 dark:bg-emerald-950/60',
        text: 'text-emerald-600 dark:text-emerald-400',
        border: 'border-emerald-600/40 dark:border-emerald-500/50',
        label: 'Authorized',
      };
    case 'PENDING':
      return {
        bg: 'bg-amber-950/40 dark:bg-amber-950/60',
        text: 'text-amber-600 dark:text-amber-400',
        border: 'border-amber-600/40 dark:border-amber-500/50',
        label: 'Authorization Pending',
      };
    case 'REVOKED':
      return {
        bg: 'bg-red-950/40 dark:bg-red-950/60',
        text: 'text-red-600 dark:text-red-400',
        border: 'border-red-600/40 dark:border-red-500/50',
        label: 'Revoked',
      };
  }
}

export function getStatusClasses(status: FindingStatus | TestRunStatus | AuditOutcome | ProjectStatus): {
  bg: string;
  text: string;
  border: string;
} {
  switch (status) {
    case 'ACTIVE':
    case 'OPEN':
    case 'RUNNING':
      return {
        bg: 'bg-sky-950/40 dark:bg-sky-950/60',
        text: 'text-sky-600 dark:text-sky-400',
        border: 'border-sky-600/40 dark:border-sky-500/50',
      };
    case 'ARCHIVED':
      return {
        bg: 'bg-slate-800/30 dark:bg-slate-800/60',
        text: 'text-slate-500 dark:text-slate-400',
        border: 'border-slate-600/30 dark:border-slate-700/50',
      };
    case 'CONFIRMED':
    case 'COMPLETED':
    case 'SUCCESS':
    case 'RESOLVED':
      return {
        bg: 'bg-emerald-950/40 dark:bg-emerald-950/60',
        text: 'text-emerald-600 dark:text-emerald-400',
        border: 'border-emerald-600/40 dark:border-emerald-500/50',
      };
    case 'FAILED':
    case 'DENIED':
    case 'BLOCKED':
      return {
        bg: 'bg-rose-950/40 dark:bg-rose-950/60',
        text: 'text-rose-600 dark:text-rose-400',
        border: 'border-rose-600/40 dark:border-rose-500/50',
      };
    case 'IN_PROGRESS':
    case 'QUEUED':
      return {
        bg: 'bg-purple-950/40 dark:bg-purple-950/60',
        text: 'text-purple-600 dark:text-purple-400',
        border: 'border-purple-600/40 dark:border-purple-500/50',
      };
    case 'FALSE_POSITIVE':
    default:
      return {
        bg: 'bg-slate-800/30 dark:bg-slate-800/60',
        text: 'text-slate-600 dark:text-slate-400',
        border: 'border-slate-600/30 dark:border-slate-700/50',
      };
  }
}

export function getRoleBadgeClasses(role: UserRole | string): {
  bg: string;
  text: string;
  border: string;
} {
  switch (role) {
    case 'ADMIN':
      return {
        bg: 'bg-violet-950/40 dark:bg-violet-950/60',
        text: 'text-violet-600 dark:text-violet-400',
        border: 'border-violet-600/40 dark:border-violet-500/50',
      };
    case 'RESEARCHER':
      return {
        bg: 'bg-cyan-950/40 dark:bg-cyan-950/60',
        text: 'text-cyan-600 dark:text-cyan-400',
        border: 'border-cyan-600/40 dark:border-cyan-500/50',
      };
    case 'ANALYST':
    default:
      return {
        bg: 'bg-slate-800/30 dark:bg-slate-800/60',
        text: 'text-slate-600 dark:text-slate-400',
        border: 'border-slate-600/30 dark:border-slate-700/50',
      };
  }
}
