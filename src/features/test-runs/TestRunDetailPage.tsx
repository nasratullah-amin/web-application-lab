import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Terminal,
  Clock,
  Bug,
  Globe,
  FileCode2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
  Copy,
  Check,
} from 'lucide-react';
import { api } from '../../lib/api';
import { TestRun, Finding } from '../../types/frontend';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge, SeverityBadge, AuthorizationBadge } from '../../components/ui/Badge';
import { Alert } from '../../components/ui/Alert';
import { formatDate, formatDuration } from '../../lib/formatting';
import { formatErrorMessage } from '../../lib/errors';

export function TestRunDetailPage() {
  const { runId } = useParams<{ runId: string }>();
  const navigate = useNavigate();

  const [testRun, setTestRun] = useState<TestRun | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedLog, setCopiedLog] = useState(false);

  useEffect(() => {
    if (!runId) return;
    setLoading(true);
    api.testRuns
      .get(runId)
      .then(async (res) => {
        setTestRun(res.testRun);
        // Load associated findings if project is known
        if (res.testRun?.projectId) {
          try {
            const fRes = await api.findings.list(res.testRun.projectId, { limit: 100 });
            const runFindings = (fRes.data || []).filter((f) => f.testRunId === runId);
            setFindings(runFindings);
          } catch {
            // ignore findings fetch failure
          }
        }
      })
      .catch((err) => setError(formatErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [runId]);

  const copyLogText = () => {
    if (!testRun?.executionLog?.messages) return;
    navigator.clipboard.writeText(testRun.executionLog.messages.join('\n'));
    setCopiedLog(true);
    setTimeout(() => setCopiedLog(false), 2000);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-1/4 animate-pulse" />
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
      </div>
    );
  }

  if (!testRun || error) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => navigate('/test-runs')} icon={<ArrowLeft className="w-4 h-4" />}>
          Back to Runs
        </Button>
        <Alert type="error" message={error || 'Test run could not be found.'} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/test-runs')}
            icon={<ArrowLeft className="w-4 h-4" />}
            className="p-2"
          >
            <span className="sr-only">Back</span>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Test Run Execution #{testRun.id.slice(-8)}
              </h1>
              <StatusBadge status={testRun.status} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Initiated on {formatDate(testRun.startedAt || testRun.createdAt)}
            </p>
          </div>
        </div>
      </div>

      {/* Target & Test Metadata Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Security Test Spec */}
        <Card>
          <CardHeader
            title="Test Specification"
            description="OWASP standard details and policy"
          />
          <CardBody className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Test Name:</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {testRun.securityTest?.name || testRun.securityTestId}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">WSTG Reference:</span>
              <span className="font-mono text-blue-600 dark:text-blue-400 font-semibold">
                {testRun.securityTest?.wstgId || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Category:</span>
              <span className="text-slate-800 dark:text-slate-200">
                {testRun.securityTest?.category || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Execution Policy:</span>
              <span className="font-mono uppercase text-slate-700 dark:text-slate-300">
                {testRun.securityTest?.executionPolicy || 'SAFE_PASSIVE'}
              </span>
            </div>
          </CardBody>
        </Card>

        {/* Target Details */}
        <Card>
          <CardHeader
            title="Target Environment"
            description="Target host boundaries"
          />
          <CardBody className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Target Name:</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {testRun.target?.name || testRun.targetId}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Target URL:</span>
              <a
                href={testRun.target?.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 truncate max-w-[200px]"
              >
                {testRun.target?.url || '—'}
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Authorization Status:</span>
              {testRun.target?.authorizationStatus ? (
                <AuthorizationBadge status={testRun.target.authorizationStatus} />
              ) : (
                <span className="text-slate-400">—</span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Probe Duration:</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {formatDuration(testRun.executionLog?.durationMs)}
              </span>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Failure Error Alert if applicable */}
      {testRun.errorDetails && (
        <Alert
          type="error"
          title="Execution Error"
          message={testRun.errorDetails}
        />
      )}

      {/* Execution Log Console */}
      <Card>
        <CardHeader
          title={
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-slate-500" />
              <span>Security Engine Execution Logs</span>
            </div>
          }
          description="Detailed step-by-step probe transcript and diagnostic indicators"
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={copyLogText}
              icon={copiedLog ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              className="text-xs py-1"
            >
              {copiedLog ? 'Copied' : 'Copy Log'}
            </Button>
          }
        />
        <CardBody className="p-0">
          <div className="bg-slate-950 p-4 font-mono text-xs text-slate-200 overflow-x-auto max-h-96 leading-relaxed">
            {testRun.executionLog?.messages && testRun.executionLog.messages.length > 0 ? (
              testRun.executionLog.messages.map((line, idx) => (
                <div key={idx} className="flex gap-3 py-0.5 hover:bg-slate-900/50">
                  <span className="text-slate-600 select-none w-8 text-right shrink-0">
                    {idx + 1}
                  </span>
                  <span className="break-all whitespace-pre-wrap">{line}</span>
                </div>
              ))
            ) : (
              <div className="text-slate-500 italic py-4 text-center">
                No execution log messages recorded.
              </div>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Findings Produced By This Run */}
      <Card>
        <CardHeader
          title={
            <div className="flex items-center gap-2">
              <Bug className="w-4 h-4 text-rose-500" />
              <span>Vulnerabilities Identified ({findings.length})</span>
            </div>
          }
          description="Security findings created as a direct result of this automated assessment"
        />
        <CardBody className="p-0">
          {findings.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No vulnerabilities or misconfigurations detected during this probe cycle.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {findings.map((finding) => (
                <div
                  key={finding.id}
                  onClick={() => navigate(`/findings/${finding.id}`)}
                  className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <SeverityBadge severity={finding.severity} />
                      <span className="text-xs font-mono text-slate-500">
                        {finding.wstgId}
                      </span>
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {finding.title}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 font-mono truncate max-w-lg">
                      {finding.affectedUrl}
                    </div>
                  </div>

                  <Button variant="ghost" size="sm" className="text-xs text-blue-600 dark:text-blue-400">
                    Inspect Finding
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
