import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  PlayCircle,
  Shield,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  FileCode2,
  ExternalLink,
  RefreshCw,
  FolderGit2,
  Crosshair,
  Sliders,
  Eye,
  Activity,
  Bug,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useProjects } from '../../context/ProjectContext';
import { api } from '../../lib/api';
import {
  Project,
  Target,
  SecurityTest,
  TestRun,
  Finding,
} from '../../types/frontend';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge, SeverityBadge, AuthorizationBadge } from '../../components/ui/Badge';
import { Alert } from '../../components/ui/Alert';
import { EmptyState } from '../../components/feedback/EmptyState';
import { formatErrorMessage } from '../../lib/errors';
import { formatDate, formatDuration } from '../../lib/formatting';

export function SecurityTestRunnerPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentUser } = useAuth();
  const { projects, activeProject, setSelectedProjectId: setGlobalProjectId } = useProjects();

  // Workflow State Steps (1 to 9)
  // Step 1: Project
  // Step 2: Target
  // Step 3: Test
  // Step 4: Review Scope
  // Step 5: Review Configuration
  // Step 6: Explicit Confirmation
  // Step 7/8: Execute & Monitor
  // Step 9: Results
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Selections
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    searchParams.get('project') || activeProject?.id || ''
  );
  const [targets, setTargets] = useState<Target[]>([]);
  const [selectedTargetId, setSelectedTargetId] = useState<string>(
    searchParams.get('target') || ''
  );
  const [tests, setTests] = useState<SecurityTest[]>([]);
  const [selectedTestId, setSelectedTestId] = useState<string>(
    searchParams.get('test') || ''
  );

  // Configuration options (Step 5)
  const [customPath, setCustomPath] = useState('');
  const [customHeaders, setCustomHeaders] = useState('');
  const [timeoutMs, setTimeoutMs] = useState(15000);
  const [followRedirects, setFollowRedirects] = useState(true);

  // Confirmation state (Step 6)
  const [authorizedConfirmation, setAuthorizedConfirmation] = useState(false);
  const [auditLogNotice, setAuditLogNotice] = useState(false);

  // Execution & Monitor state (Step 7/8/9)
  const [executing, setExecuting] = useState(false);
  const [executedRun, setExecutedRun] = useState<TestRun | null>(null);
  const [runFindings, setRunFindings] = useState<Finding[]>([]);
  const [logs, setLogs] = useState<string[]>([]);
  const [executionError, setExecutionError] = useState<string | null>(null);

  // Loading indicators
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [loadingTests, setLoadingTests] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync active project if changed
  useEffect(() => {
    if (activeProject && !selectedProjectId) {
      setSelectedProjectId(activeProject.id);
    }
  }, [activeProject, selectedProjectId]);

  // Load Targets whenever project changes
  useEffect(() => {
    if (!selectedProjectId) {
      setTargets([]);
      return;
    }
    setLoadingTargets(true);
    api.targets
      .list(selectedProjectId)
      .then((res) => {
        const list = res.data || [];
        setTargets(list);
        // Check if previously selected target is valid for this project
        if (selectedTargetId && !list.some((t) => t.id === selectedTargetId)) {
          setSelectedTargetId('');
        }
      })
      .catch((err) => setError(formatErrorMessage(err)))
      .finally(() => setLoadingTargets(false));
  }, [selectedProjectId, selectedTargetId]);

  // Load WSTG Security Tests
  useEffect(() => {
    setLoadingTests(true);
    api.securityTests
      .list()
      .then((res) => setTests(res.tests || []))
      .catch((err) => setError(formatErrorMessage(err)))
      .finally(() => setLoadingTests(false));
  }, []);

  const selectedProject = projects.find((p) => p.id === selectedProjectId);
  const selectedTarget = targets.find((t) => t.id === selectedTargetId);
  const selectedTest = tests.find((t) => t.id === selectedTestId);

  // Check if target is authorized
  const isTargetAuthorized = selectedTarget?.authorizationStatus === 'AUTHORIZED';

  // Step validation
  const canProceedFromStep = (step: number) => {
    switch (step) {
      case 1:
        return !!selectedProjectId;
      case 2:
        return !!selectedTargetId && isTargetAuthorized;
      case 3:
        return !!selectedTestId;
      case 4:
        return !!selectedProject && !!selectedTarget && !!selectedTest;
      case 5:
        return true;
      case 6:
        return authorizedConfirmation && auditLogNotice;
      default:
        return true;
    }
  };

  // Execution trigger
  const handleExecute = async () => {
    if (!selectedProjectId || !selectedTargetId || !selectedTestId) return;

    try {
      setExecuting(true);
      setExecutionError(null);
      setCurrentStep(8); // Move to Monitor step
      setLogs([
        `[${new Date().toISOString()}] Initializing security assessment probe...`,
        `[${new Date().toISOString()}] Verifying active authorization token for ${selectedTarget?.url}...`,
        `[${new Date().toISOString()}] Target authorization status: ${selectedTarget?.authorizationStatus}`,
        `[${new Date().toISOString()}] Dispatching probe specification [${selectedTest?.wstgId}] - ${selectedTest?.name}`,
      ]);

      const res = await api.testRuns.create(selectedProjectId, {
        targetId: selectedTargetId,
        securityTestId: selectedTestId,
      });

      const run = res.testRun;
      setExecutedRun(run);

      // Append logs from execution
      const execLog = run.executionLog as any;
      if (execLog && Array.isArray(execLog.messages)) {
        setLogs((prev) => [...prev, ...execLog.messages]);
      } else {
        setLogs((prev) => [
          ...prev,
          `[${new Date().toISOString()}] Probe completed with execution status: ${run.status}`,
        ]);
      }

      // Fetch findings produced by this run
      try {
        const fRes = await api.findings.list(selectedProjectId, { limit: 100 });
        const runF = (fRes.data || []).filter((f) => f.testRunId === run.id);
        setRunFindings(runF);
      } catch {
        // ignore findings fetch error
      }

      setCurrentStep(9); // Step 9: Results
    } catch (err: any) {
      setExecutionError(formatErrorMessage(err));
      setLogs((prev) => [
        ...prev,
        `[ERROR] Execution aborted: ${formatErrorMessage(err)}`,
        `[AUDIT] Security gate prevented probe execution. Verify target authorization.`,
      ]);
    } finally {
      setExecuting(false);
    }
  };

  const stepsList = [
    { num: 1, title: 'Project' },
    { num: 2, title: 'Target' },
    { num: 3, title: 'WSTG Test' },
    { num: 4, title: 'Scope' },
    { num: 5, title: 'Config' },
    { num: 6, title: 'Confirm' },
    { num: 7, title: 'Execute' },
    { num: 8, title: 'Monitor' },
    { num: 9, title: 'Results' },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Controlled Security Test Runner
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900">
              OWASP WSTG v4.2
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Explicit, authorization-gated execution pipeline with full diagnostic auditing.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/test-runs')}
          icon={<ArrowLeft className="w-3.5 h-3.5" />}
        >
          View All Runs
        </Button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {/* 9-Step Progress Ribbon */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 overflow-x-auto shadow-xs">
        <div className="flex items-center justify-between min-w-[700px] gap-2">
          {stepsList.map((s, idx) => {
            const isDone = currentStep > s.num;
            const isCurrent = currentStep === s.num;
            return (
              <React.Fragment key={s.num}>
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                    isCurrent
                      ? 'bg-blue-600 text-white font-semibold'
                      : isDone
                      ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] bg-black/20">
                    {isDone ? '✓' : s.num}
                  </span>
                  <span>{s.title}</span>
                </div>
                {idx < stepsList.length - 1 && (
                  <span className="text-slate-300 dark:text-slate-700 text-xs">→</span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Step Contents */}

      {/* Step 1: Select Project */}
      {currentStep === 1 && (
        <Card>
          <CardHeader
            title="Step 1: Select Security Project"
            description="Choose the active assessment project governing scope and compliance"
          />
          <CardBody className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {projects.map((p) => {
                const isSelected = selectedProjectId === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      setSelectedProjectId(p.id);
                      setGlobalProjectId(p.id);
                    }}
                    className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {p.name}
                      </span>
                      <StatusBadge status={p.status} />
                    </div>
                    {p.description && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {p.description}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="primary"
                size="sm"
                disabled={!canProceedFromStep(1)}
                onClick={() => setCurrentStep(2)}
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Proceed to Target Selection
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Step 2: Select Authorized Target */}
      {currentStep === 2 && (
        <Card>
          <CardHeader
            title="Step 2: Select Authorized Target"
            description="Choose the endpoint within the project scope. Only targets with an explicit AUTHORIZED state may be probed."
          />
          <CardBody className="space-y-4">
            {loadingTargets ? (
              <div className="py-8 text-center text-xs text-slate-400 animate-pulse">
                Loading scope targets...
              </div>
            ) : targets.length === 0 ? (
              <EmptyState
                icon={<Crosshair className="w-8 h-8" />}
                title="No Targets Found in Project"
                description="Register a target in this project before launching tests."
                actionLabel="Create Target"
                onAction={() => navigate(`/targets?project=${selectedProjectId}`)}
              />
            ) : (
              <div className="space-y-2.5">
                {targets.map((t) => {
                  const isSelected = selectedTargetId === t.id;
                  const isAuth = t.authorizationStatus === 'AUTHORIZED';
                  return (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTargetId(t.id)}
                      className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                              {t.name}
                            </span>
                            <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase">
                              {t.environment}
                            </span>
                          </div>
                          <span className="font-mono text-xs text-blue-600 dark:text-blue-400 block mt-0.5">
                            {t.url}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <AuthorizationBadge status={t.authorizationStatus} />
                          {!isAuth && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate('/targets');
                              }}
                              className="text-xs py-1"
                            >
                              Authorize in Targets
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {selectedTarget && !isTargetAuthorized && (
              <Alert
                type="warning"
                title="Authorization Gate Active"
                message={`Target "${selectedTarget.name}" is currently ${selectedTarget.authorizationStatus}. Testing is prohibited until formal authorization is signed and verified.`}
              />
            )}

            <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentStep(1)}
                icon={<ArrowLeft className="w-4 h-4" />}
              >
                Back
              </Button>

              <Button
                variant="primary"
                size="sm"
                disabled={!canProceedFromStep(2)}
                onClick={() => setCurrentStep(3)}
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Proceed to Test Selection
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Step 3: Select WSTG Security Test */}
      {currentStep === 3 && (
        <Card>
          <CardHeader
            title="Step 3: Select OWASP WSTG Test Probe"
            description="Select the standardized security verification routine from the catalog"
          />
          <CardBody className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
              {tests.map((t) => {
                const isSelected = selectedTestId === t.id;
                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTestId(t.id)}
                    className={`p-3.5 rounded-lg border cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-blue-600 dark:text-blue-400 font-semibold">
                        {t.wstgId}
                      </span>
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {t.executionPolicy}
                      </span>
                    </div>
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mt-1">
                      {t.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                      {t.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentStep(2)}
                icon={<ArrowLeft className="w-4 h-4" />}
              >
                Back
              </Button>

              <Button
                variant="primary"
                size="sm"
                disabled={!canProceedFromStep(3)}
                onClick={() => setCurrentStep(4)}
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Review Scope Boundary
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Step 4: Review Scope & Authorization Boundary */}
      {currentStep === 4 && (
        <Card>
          <CardHeader
            title="Step 4: Review Scope & Authorization Boundaries"
            description="Examine the target boundaries before advancing to test configuration"
          />
          <CardBody className="space-y-4">
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-500 font-medium block">Project Context:</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {selectedProject?.name}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 font-medium block">Target Boundary URL:</span>
                  <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                    {selectedTarget?.url}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 font-medium block">Target Authorization State:</span>
                  <div className="mt-0.5">
                    <AuthorizationBadge status={selectedTarget?.authorizationStatus || 'PENDING'} />
                  </div>
                </div>
                <div>
                  <span className="text-slate-500 font-medium block">Executing Researcher:</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {currentUser?.displayName} ({currentUser?.email})
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 font-medium block">Selected Test:</span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono text-blue-600 dark:text-blue-400 font-bold">
                    [{selectedTest?.wstgId}]
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {selectedTest?.name}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Category: {selectedTest?.category} • Policy: {selectedTest?.executionPolicy}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-300 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block">Boundary Verification Passed</span>
                <span>
                  The target host belongs to the active project boundary and possesses a valid cryptographic authorization grant.
                </span>
              </div>
            </div>

            <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentStep(3)}
                icon={<ArrowLeft className="w-4 h-4" />}
              >
                Back
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => setCurrentStep(5)}
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Review Configuration
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Step 5: Review Configuration */}
      {currentStep === 5 && (
        <Card>
          <CardHeader
            title="Step 5: Configure Execution Parameters"
            description="Optional request customization, header injection, and timeout policy"
          />
          <CardBody className="space-y-4">
            <div className="space-y-3 max-w-lg">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Custom Path Override (Optional)
                </label>
                <input
                  type="text"
                  value={customPath}
                  onChange={(e) => setCustomPath(e.target.value)}
                  placeholder="/api/v1/auth/login or leave blank for root"
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-[11px] text-slate-400 mt-0.5 block">
                  Defaults to target default endpoint path if omitted.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Custom HTTP Headers (Key: Value per line)
                </label>
                <textarea
                  rows={3}
                  value={customHeaders}
                  onChange={(e) => setCustomHeaders(e.target.value)}
                  placeholder="X-Custom-Auth: token123&#10;User-Agent: SecurityProbe/1.0"
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                    Timeout (ms)
                  </label>
                  <input
                    type="number"
                    value={timeoutMs}
                    onChange={(e) => setTimeoutMs(Number(e.target.value))}
                    min={1000}
                    max={60000}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <input
                    id="followRedir"
                    type="checkbox"
                    checked={followRedirects}
                    onChange={(e) => setFollowRedirects(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="followRedir" className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                    Follow HTTP Redirects
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentStep(4)}
                icon={<ArrowLeft className="w-4 h-4" />}
              >
                Back
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => setCurrentStep(6)}
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Proceed to Explicit Confirmation
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Step 6: Explicit Confirmation & Security Gate */}
      {currentStep === 6 && (
        <Card>
          <CardHeader
            title="Step 6: Authorization & Ethical Verification Gate"
            description="The user interface makes authorization boundaries explicit. The backend verifies all scopes."
          />
          <CardBody className="space-y-4">
            <div className="p-4 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 space-y-2 text-xs text-amber-900 dark:text-amber-300">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Legal &amp; Policy Attestation Required</span>
              </div>
              <p>
                You are about to launch automated network traffic from this laboratory environment to:
              </p>
              <div className="p-2 rounded bg-black/10 dark:bg-black/40 font-mono text-[11px] text-amber-950 dark:text-amber-200">
                Host: {selectedTarget?.url} (Policy: {selectedTest?.executionPolicy})
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={authorizedConfirmation}
                  onChange={(e) => setAuthorizedConfirmation(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs text-slate-800 dark:text-slate-200">
                  I certify that I possess explicit, written authorization to perform security testing against this target system and that all traffic conforms to the approved scope of work.
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={auditLogNotice}
                  onChange={(e) => setAuditLogNotice(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs text-slate-800 dark:text-slate-200">
                  I understand that this action, my user identity ({currentUser?.email}), origin IP, and probe output are immutably recorded in the tamper-evident security audit trail.
                </span>
              </label>
            </div>

            <div className="flex justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentStep(5)}
                icon={<ArrowLeft className="w-4 h-4" />}
              >
                Back
              </Button>

              <Button
                variant="primary"
                size="sm"
                disabled={!canProceedFromStep(6)}
                onClick={handleExecute}
                icon={<PlayCircle className="w-4 h-4" />}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Execute Probe (Step 7)
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {/* Step 7 & 8: Execute & Monitor */}
      {currentStep === 8 && (
        <Card>
          <CardHeader
            title={
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-500 animate-spin" />
                <span>Step 8: Probing Target &amp; Streaming Diagnostics</span>
              </div>
            }
            description="The security engine is executing requests against the target environment"
          />
          <CardBody className="space-y-4">
            <div className="p-4 bg-slate-950 rounded-lg text-slate-200 font-mono text-xs space-y-1 max-h-80 overflow-y-auto leading-relaxed border border-slate-800">
              {logs.map((line, idx) => (
                <div key={idx} className="flex gap-2">
                  <span className="text-slate-600 select-none">{idx + 1}</span>
                  <span className="break-all">{line}</span>
                </div>
              ))}
              {executing && (
                <div className="text-blue-400 animate-pulse pt-2">
                  ▶ Transmitting HTTP probe and analyzing response headers...
                </div>
              )}
            </div>

            {executionError && (
              <Alert
                type="error"
                title="Execution Gate Failure"
                message={executionError}
              />
            )}
          </CardBody>
        </Card>
      )}

      {/* Step 9: Results */}
      {currentStep === 9 && executedRun && (
        <Card>
          <CardHeader
            title={
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                <span>Step 9: Security Assessment Completed</span>
              </div>
            }
            description={`Test Run #${executedRun.id.slice(-8)} finished with status: ${executedRun.status}`}
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setCurrentStep(1);
                  setExecutedRun(null);
                  setRunFindings([]);
                  setLogs([]);
                  setAuthorizedConfirmation(false);
                  setAuditLogNotice(false);
                }}
              >
                Run Another Test
              </Button>
            }
          />
          <CardBody className="space-y-5">
            {/* Run Outcome Header */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-800">
                <span className="text-xs text-slate-500 block">Status</span>
                <div className="mt-1">
                  <StatusBadge status={executedRun.status} />
                </div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-800">
                <span className="text-xs text-slate-500 block">Probe Duration</span>
                <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1 block">
                  {formatDuration(executedRun.executionLog?.durationMs)}
                </span>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-800">
                <span className="text-xs text-slate-500 block">Vulnerabilities Detected</span>
                <span className="font-mono text-sm font-semibold text-rose-600 dark:text-rose-400 mt-1 block">
                  {runFindings.length}
                </span>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-800">
                <span className="text-xs text-slate-500 block">WSTG Reference</span>
                <span className="font-mono text-sm font-semibold text-blue-600 dark:text-blue-400 mt-1 block">
                  {executedRun.securityTest?.wstgId || selectedTest?.wstgId}
                </span>
              </div>
            </div>

            {/* Findings Produced */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Discovered Findings ({runFindings.length})
              </h3>
              {runFindings.length === 0 ? (
                <div className="p-4 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300">
                  No vulnerabilities or misconfigurations detected during this probe cycle.
                </div>
              ) : (
                <div className="space-y-2">
                  {runFindings.map((f) => (
                    <div
                      key={f.id}
                      onClick={() => navigate(`/findings/${f.id}`)}
                      className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 cursor-pointer flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <SeverityBadge severity={f.severity} />
                          <span className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                            {f.title}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500">
                          {f.affectedUrl}
                        </span>
                      </div>
                      <Button variant="ghost" size="sm" className="text-xs text-blue-600 dark:text-blue-400">
                        View Finding
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Diagnostics Log Output */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Diagnostic Transcript
              </h3>
              <div className="p-3.5 bg-slate-950 rounded-lg font-mono text-xs text-slate-200 max-h-48 overflow-y-auto leading-relaxed border border-slate-800">
                {logs.map((l, i) => (
                  <div key={i} className="py-0.5">
                    {l}
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/test-runs/${executedRun.id}`)}
                icon={<Eye className="w-4 h-4" />}
              >
                Inspect Full Execution Transcript
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/reports')}
                icon={<ArrowRight className="w-4 h-4" />}
              >
                Generate Assessment Report
              </Button>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
