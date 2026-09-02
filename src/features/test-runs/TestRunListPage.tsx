import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PlayCircle,
  RefreshCw,
  Clock,
  Bug,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import { useProjects } from '../../context/ProjectContext';
import { api } from '../../lib/api';
import { TestRun } from '../../types/frontend';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { TableWrapper, TableHead, TableBody, TableRow, TableCell, TableHeaderCell } from '../../components/ui/Table';
import { StatusBadge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/feedback/EmptyState';
import { SkeletonTable } from '../../components/feedback/LoadingSkeleton';
import { formatDate, formatDuration } from '../../lib/formatting';
import { formatErrorMessage } from '../../lib/errors';
import { Alert } from '../../components/ui/Alert';

export function TestRunListPage() {
  const { activeProject } = useProjects();
  const navigate = useNavigate();

  const [testRuns, setTestRuns] = useState<TestRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTestRuns = useCallback(async () => {
    if (!activeProject) {
      setTestRuns([]);
      setLoading(false);
      return;
    }

    try {
      setRefreshing(true);
      const res = await api.testRuns.list(activeProject.id, 1, 100);
      setTestRuns(res.data || []);
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeProject]);

  useEffect(() => {
    loadTestRuns();
  }, [loadTestRuns]);

  if (!activeProject) {
    return (
      <div className="py-6">
        <EmptyState
          icon={<PlayCircle className="w-8 h-8" />}
          title="No Project Selected"
          description="Select a project to view security test run logs."
          actionLabel="View Projects"
          onAction={() => navigate('/projects')}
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
              Security Test Runs
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {activeProject.name}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Historical audit execution log of automated probe cycles and vulnerability sweeps.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={loadTestRuns}
            loading={refreshing}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/security-tests')}
            icon={<PlayCircle className="w-3.5 h-3.5" />}
          >
            Launch New Test
          </Button>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {loading ? (
        <SkeletonTable rows={5} cols={6} />
      ) : testRuns.length === 0 ? (
        <EmptyState
          icon={<PlayCircle className="w-8 h-8" />}
          title="No Security Test Runs Recorded"
          description="Select a security test from the WSTG catalog to execute an automated probe cycle."
          actionLabel="Open Test Catalog"
          onAction={() => navigate('/security-tests')}
        />
      ) : (
        <Card>
          <TableWrapper>
            <TableHead>
              <tr>
                <TableHeaderCell>Test Suite &amp; Standard</TableHeaderCell>
                <TableHeaderCell>Target Endpoint</TableHeaderCell>
                <TableHeaderCell>Outcome Status</TableHeaderCell>
                <TableHeaderCell>Findings</TableHeaderCell>
                <TableHeaderCell>Duration</TableHeaderCell>
                <TableHeaderCell>Executed At</TableHeaderCell>
                <TableHeaderCell className="text-right">Details</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {testRuns.map((run) => (
                <TableRow
                  key={run.id}
                  onClick={() => navigate(`/test-runs/${run.id}`)}
                  className="cursor-pointer"
                >
                  <TableCell>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {run.securityTest?.name || run.securityTestId}
                    </div>
                    {run.securityTest?.wstgId && (
                      <span className="font-mono text-xs text-blue-600 dark:text-blue-400">
                        {run.securityTest.wstgId}
                      </span>
                    )}
                  </TableCell>

                  <TableCell>
                    <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {run.target?.name || run.targetId}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500 truncate max-w-xs">
                      {run.target?.url}
                    </div>
                  </TableCell>

                  <TableCell>
                    <StatusBadge status={run.status} />
                  </TableCell>

                  <TableCell>
                    {run.findingsCount !== undefined && run.findingsCount > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60">
                        <Bug className="w-3 h-3" />
                        {run.findingsCount}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">0</span>
                    )}
                  </TableCell>

                  <TableCell className="text-xs font-mono text-slate-500 whitespace-nowrap">
                    {formatDuration(run.executionLog?.durationMs)}
                  </TableCell>

                  <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                    {formatDate(run.startedAt || run.createdAt)}
                  </TableCell>

                  <TableCell className="text-right">
                    <span className="text-xs text-blue-600 dark:text-blue-400 font-medium inline-flex items-center gap-1 hover:underline">
                      View Logs
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </TableWrapper>
        </Card>
      )}
    </div>
  );
}
