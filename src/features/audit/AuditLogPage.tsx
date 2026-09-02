import React, { useState, useEffect, useCallback } from 'react';
import {
  ClipboardList,
  RefreshCw,
  Search,
  Filter,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Terminal,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { AuditLog, AuditOutcome } from '../../types/frontend';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { TableWrapper, TableHead, TableBody, TableRow, TableCell, TableHeaderCell } from '../../components/ui/Table';
import { StatusBadge, RoleBadge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/feedback/EmptyState';
import { SkeletonTable } from '../../components/feedback/LoadingSkeleton';
import { formatDate } from '../../lib/formatting';
import { formatErrorMessage } from '../../lib/errors';
import { Alert } from '../../components/ui/Alert';

export function AuditLogPage() {
  const { currentUser } = useAuth();

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const loadAuditLogs = useCallback(async () => {
    try {
      setRefreshing(true);
      setError(null);
      const res = await api.auditLogs.list(page, 50);
      setLogs(res.data || []);
      setTotalPages(res.pagination?.totalPages || 1);
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page]);

  useEffect(() => {
    loadAuditLogs();
  }, [loadAuditLogs]);

  const canAccess = currentUser?.role === 'ADMIN' || currentUser?.role === 'RESEARCHER';

  if (!canAccess) {
    return (
      <div className="py-6">
        <Alert
          type="error"
          title="Access Restricted"
          message="Audit log inspection requires Administrator or Lead Researcher privileges."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Security Audit Trail
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              Immutable Governance Log
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Tamper-evident records of authentication events, target modifications, and probe executions.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadAuditLogs}
          loading={refreshing}
          icon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Refresh Log
        </Button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {loading ? (
        <SkeletonTable rows={6} cols={6} />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="w-8 h-8" />}
          title="No Audit Logs Recorded"
          description="System events and security actions will be recorded here automatically."
        />
      ) : (
        <Card>
          <TableWrapper>
            <TableHead>
              <tr>
                <TableHeaderCell>Timestamp</TableHeaderCell>
                <TableHeaderCell>Actor</TableHeaderCell>
                <TableHeaderCell>Action Type</TableHeaderCell>
                <TableHeaderCell>Resource</TableHeaderCell>
                <TableHeaderCell>Outcome</TableHeaderCell>
                <TableHeaderCell>Source IP</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {logs.map((log) => (
                <TableRow
                  key={log.id}
                  onClick={() => setSelectedLog(selectedLog?.id === log.id ? null : log)}
                  className="cursor-pointer"
                >
                  <TableCell className="font-mono text-xs text-slate-500 whitespace-nowrap">
                    {formatDate(log.timestamp)}
                  </TableCell>

                  <TableCell>
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                      {log.actorEmail}
                    </div>
                    <div className="mt-0.5">
                      <RoleBadge role={log.actorRole} />
                    </div>
                  </TableCell>

                  <TableCell>
                    <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {log.action}
                    </span>
                  </TableCell>

                  <TableCell className="text-xs text-slate-600 dark:text-slate-400">
                    <span className="font-mono">{log.resourceType}</span>
                    {log.resourceId && (
                      <span className="text-[11px] text-slate-400 block font-mono truncate max-w-[140px]">
                        ID: {log.resourceId}
                      </span>
                    )}
                  </TableCell>

                  <TableCell>
                    <StatusBadge status={log.outcome} />
                  </TableCell>

                  <TableCell className="font-mono text-xs text-slate-500 whitespace-nowrap">
                    {log.ipAddress || '127.0.0.1'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </TableWrapper>

          {/* Expanded Metadata Preview */}
          {selectedLog && (
            <div className="p-4 bg-slate-950 border-t border-slate-800 text-xs font-mono text-slate-200">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800 text-slate-400">
                <span>Event Metadata: {selectedLog.action}</span>
                <span>ID: {selectedLog.id}</span>
              </div>
              <pre className="overflow-x-auto text-[11px]">
                {JSON.stringify(selectedLog.metadata || {}, null, 2)}
              </pre>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
