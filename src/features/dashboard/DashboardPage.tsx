import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Shield,
  Crosshair,
  Bug,
  PlayCircle,
  FolderGit2,
  FileText,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  Plus,
  Play,
  ShieldCheck,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useProjects } from '../../context/ProjectContext';
import { api } from '../../lib/api';
import { Target, Finding, TestRun, SeverityLevel } from '../../types/frontend';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { SeverityBadge, StatusBadge, AuthorizationBadge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/feedback/EmptyState';
import { SkeletonCard, SkeletonTable } from '../../components/feedback/LoadingSkeleton';
import { formatDate, formatDuration } from '../../lib/formatting';

export function DashboardPage() {
  const { currentUser, systemHealth } = useAuth();
  const { activeProject, projects } = useProjects();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [targets, setTargets] = useState<Target[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [testRuns, setTestRuns] = useState<TestRun[]>([]);

  const loadDashboardData = useCallback(async () => {
    if (!activeProject) {
      setTargets([]);
      setFindings([]);
      setTestRuns([]);
      setLoading(false);
      return;
    }

    try {
      setRefreshing(true);
      const [targetsRes, findingsRes, testRunsRes] = await Promise.all([
        api.targets.list(activeProject.id, 1, 50).catch(() => ({ data: [], pagination: { total: 0, page: 1, limit: 50, totalPages: 0 } })),
        api.findings.list(activeProject.id, { limit: 100 }).catch(() => ({ data: [], pagination: { total: 0, page: 1, limit: 100, totalPages: 0 } })),
        api.testRuns.list(activeProject.id, 1, 20).catch(() => ({ data: [], pagination: { total: 0, page: 1, limit: 20, totalPages: 0 } })),
      ]);

      setTargets(targetsRes.data || []);
      setFindings(findingsRes.data || []);
      setTestRuns(testRunsRes.data || []);
    } catch (err) {
      console.error('Error fetching dashboard metrics:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeProject]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  if (!activeProject && projects.length === 0) {
    return (
      <div className="py-6">
        <EmptyState
          icon={<FolderGit2 className="w-6 h-6" />}
          title="No Security Projects Found"
          description="Get started by creating your first security research project and defining target applications to test."
          actionLabel="Create First Project"
          onAction={() => navigate('/projects')}
        />
      </div>
    );
  }

  // Calculate real metrics
  const totalTargets = targets.length;
  const authorizedTargets = targets.filter((t) => t.authorizationStatus === 'AUTHORIZED').length;
  const pendingTargets = targets.filter((t) => t.authorizationStatus === 'PENDING').length;

  const severityCounts: Record<SeverityLevel, number> = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
    INFORMATIONAL: 0,
  };
  findings.forEach((f) => {
    if (severityCounts[f.severity] !== undefined) {
      severityCounts[f.severity]++;
    }
  });

  const severityChartData = [
    { name: 'Critical', count: severityCounts.CRITICAL, fill: '#dc2626' },
    { name: 'High', count: severityCounts.HIGH, fill: '#ea580c' },
    { name: 'Medium', count: severityCounts.MEDIUM, fill: '#d97706' },
    { name: 'Low', count: severityCounts.LOW, fill: '#2563eb' },
    { name: 'Info', count: severityCounts.INFORMATIONAL, fill: '#64748b' },
  ];

  const totalFindings = findings.length;

  // Run status counts
  const runStatusCounts: Record<string, number> = {
    COMPLETED: 0,
    FAILED: 0,
    RUNNING: 0,
    QUEUED: 0,
  };
  testRuns.forEach((r) => {
    if (runStatusCounts[r.status] !== undefined) {
      runStatusCounts[r.status]++;
    }
  });

  const runStatusData = [
    { name: 'Completed', value: runStatusCounts.COMPLETED, color: '#10b981' },
    { name: 'Failed', value: runStatusCounts.FAILED, color: '#f43f5e' },
    { name: 'Running', value: runStatusCounts.RUNNING, color: '#0284c7' },
    { name: 'Queued', value: runStatusCounts.QUEUED, color: '#8b5cf6' },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Header Bar & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Security Operations Console
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {activeProject?.name || 'All Projects'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real-time vulnerability telemetry, authorized target surface, and automated WSTG execution logs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadDashboardData}
            loading={refreshing}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Sync Telemetry
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/test-runner')}
            icon={<Play className="w-3.5 h-3.5" />}
          >
            Launch Test
          </Button>
        </div>
      </div>

      {/* Scope & Security Posture Banner */}
      <div className="bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded bg-blue-600/10 dark:bg-blue-900/30 border border-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {activeProject ? activeProject.name : 'No Project Selected'}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                  SSRF Guard: Active
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                  RFC 2606 Enforced
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
                {activeProject?.description ||
                  'Security assessment boundary covering authorized endpoints, cryptographic verification, and non-destructive automated probing.'}
              </p>
            </div>
          </div>

          {/* Quick Nav Shortcuts */}
          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/targets')}
              className="text-xs py-1 px-2"
              icon={<Crosshair className="w-3 h-3 text-slate-400" />}
            >
              Targets ({totalTargets})
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/findings')}
              className="text-xs py-1 px-2"
              icon={<Bug className="w-3 h-3 text-slate-400" />}
            >
              Findings ({totalFindings})
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/reports')}
              className="text-xs py-1 px-2"
              icon={<FileText className="w-3 h-3 text-slate-400" />}
            >
              Reports
            </Button>
          </div>
        </div>
      </div>

      {/* Ephemeral in-memory database notification banner if applicable */}
      {systemHealth?.database?.mode === 'in_memory_ephemeral' && (
        <div className="flex items-center gap-2.5 p-3 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            <strong>Laboratory Session Storage:</strong> Running with in-memory persistence.
            Test data will remain active during this session.
          </span>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardBody className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Total Targets
              </span>
              <Crosshair className="w-4 h-4 text-blue-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {totalTargets}
              </span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {authorizedTargets} Authorized
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-between">
              <span>{pendingTargets} Pending Review</span>
              <Link to="/targets" className="text-blue-600 dark:text-blue-400 hover:underline">
                Manage
              </Link>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Total Findings
              </span>
              <Bug className="w-4 h-4 text-rose-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {totalFindings}
              </span>
              <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                {severityCounts.CRITICAL + severityCounts.HIGH} High / Crit
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-between">
              <span>{severityCounts.MEDIUM} Medium • {severityCounts.LOW} Low</span>
              <Link to="/findings" className="text-blue-600 dark:text-blue-400 hover:underline">
                Triage
              </Link>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Executed Runs
              </span>
              <PlayCircle className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {testRuns.length}
              </span>
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {runStatusCounts.COMPLETED} Succeeded
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-between">
              <span>{runStatusCounts.FAILED} Failed</span>
              <Link to="/test-runs" className="text-blue-600 dark:text-blue-400 hover:underline">
                History
              </Link>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Authorization Posture
              </span>
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {authorizedTargets > 0 ? 'Compliant' : 'Unconfigured'}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {authorizedTargets > 0 ? 'Targets confirmed with authorization' : 'Authorize targets before scanning'}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Severity Distribution */}
        <Card>
          <CardHeader
            title="Vulnerabilities by Severity"
            description="Breakdown of recorded security findings across scope"
          />
          <CardBody>
            {totalFindings === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center p-4">
                <ShieldCheck className="w-10 h-10 text-slate-400 dark:text-slate-600 mb-2" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No Findings Recorded Yet
                </p>
                <p className="text-xs text-slate-500 max-w-xs mt-1">
                  Execute tests against authorized targets to detect vulnerabilities and misconfigurations.
                </p>
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={severityChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                    <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {severityChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Test Run Outcomes */}
        <Card>
          <CardHeader
            title="Security Test Run Outcomes"
            description="Status telemetry of executed probe cycles"
          />
          <CardBody>
            {testRuns.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center p-4">
                <PlayCircle className="w-10 h-10 text-slate-400 dark:text-slate-600 mb-2" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  No Test Runs Executed
                </p>
                <p className="text-xs text-slate-500 max-w-xs mt-1">
                  Launch an automated WSTG check to evaluate your endpoints for header or SSL misconfigurations.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/security-tests')}
                  className="mt-3"
                >
                  View Test Catalog
                </Button>
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={runStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                    >
                      {runStatusData.map((entry, index) => (
                        <Cell key={`cell-status-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: '6px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Critical & High Vulnerabilities Triage Queue */}
      <Card>
        <CardHeader
          title="Active Vulnerability Triage Queue"
          description="High-priority and critical security findings requiring remediation"
          action={
            <Link
              to="/findings"
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-medium"
            >
              View All Findings ({totalFindings})
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        />
        <CardBody className="p-0">
          {findings.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No security findings recorded for this project scope.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-850/80 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-2.5">Severity</th>
                    <th className="px-4 py-2.5">Vulnerability</th>
                    <th className="px-4 py-2.5">Target Endpoint</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {findings.slice(0, 5).map((f) => (
                    <tr
                      key={f.id}
                      onClick={() => navigate(`/findings/${f.id}`)}
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <SeverityBadge severity={f.severity} />
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                        <div>{f.title}</div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {f.wstgId} {f.cvssScore ? `• CVSS ${f.cvssScore}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-xs">
                        {f.affectedUrl}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <StatusBadge status={f.status} />
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <span className="text-blue-600 dark:text-blue-400 font-medium inline-flex items-center gap-1">
                          Investigate <ArrowRight className="w-3 h-3" />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Recent Test Runs & Quick Actions */}
      <Card>
        <CardHeader
          title="Recent Security Test Runs"
          description="Most recent automated security engine executions"
          action={
            <Link
              to="/test-runs"
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-medium"
            >
              View All Runs
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        />
        <CardBody className="p-0">
          {testRuns.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No recent test runs to display.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {testRuns.slice(0, 5).map((run) => (
                <div
                  key={run.id}
                  onClick={() => navigate(`/test-runs/${run.id}`)}
                  className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <StatusBadge status={run.status} />
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <span>{run.securityTest?.name || run.securityTestId}</span>
                        {run.securityTest?.wstgId && (
                          <span className="font-mono text-[10px] text-slate-500">
                            [{run.securityTest.wstgId}]
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Target: {run.target?.name || run.targetId} • Started {formatDate(run.startedAt || run.createdAt)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-500 font-mono">
                      {formatDuration(run.executionLog?.durationMs)}
                    </span>
                    {run.findingsCount !== undefined && run.findingsCount > 0 && (
                      <span className="px-2 py-0.5 rounded text-xs font-semibold bg-rose-950/40 text-rose-400 border border-rose-800/40">
                        {run.findingsCount} {run.findingsCount === 1 ? 'Finding' : 'Findings'}
                      </span>
                    )}
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
