import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { SeverityBadge, AuthorizationBadge, StatusBadge } from '../../components/ui/Badge';
import { formatErrorMessage } from '../../lib/errors';
import { api } from '../../lib/api';
import { SecurityTest, Target } from '../../types/frontend';
import { useProjects } from '../../context/ProjectContext';
import { Play, ShieldAlert, CheckCircle2, AlertTriangle, ArrowRight, ExternalLink } from 'lucide-react';

interface ExecuteTestModalProps {
  test: SecurityTest | null;
  defaultTargetId?: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (testRunId: string) => void;
}

export function ExecuteTestModal({
  test,
  defaultTargetId,
  isOpen,
  onClose,
  onSuccess,
}: ExecuteTestModalProps) {
  const { activeProject } = useProjects();
  const navigate = useNavigate();

  const [targets, setTargets] = useState<Target[]>([]);
  const [selectedTargetId, setSelectedTargetId] = useState<string>(defaultTargetId || '');
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [executionResult, setExecutionResult] = useState<any | null>(null);

  useEffect(() => {
    if (isOpen && activeProject) {
      setLoadingTargets(true);
      setError(null);
      setExecutionResult(null);
      api.targets
        .list(activeProject.id, 1, 100)
        .then((res) => {
          const list = res.data || [];
          setTargets(list);
          if (defaultTargetId && list.some((t) => t.id === defaultTargetId)) {
            setSelectedTargetId(defaultTargetId);
          } else if (list.length > 0) {
            // Pick first authorized target or first target
            const firstAuth = list.find((t) => t.authorizationStatus === 'AUTHORIZED');
            setSelectedTargetId(firstAuth ? firstAuth.id : list[0].id);
          }
        })
        .catch((err) => setError(formatErrorMessage(err)))
        .finally(() => setLoadingTargets(false));
    }
  }, [isOpen, activeProject, defaultTargetId]);

  if (!test || !activeProject) return null;

  const selectedTarget = targets.find((t) => t.id === selectedTargetId) || null;
  const isTargetAuthorized = selectedTarget?.authorizationStatus === 'AUTHORIZED';

  const handleExecute = async () => {
    if (!selectedTargetId) {
      setError('Please select a target.');
      return;
    }

    if (!isTargetAuthorized) {
      setError('Selected target is not AUTHORIZED. Testing is blocked.');
      return;
    }

    try {
      setExecuting(true);
      setError(null);
      const res = await api.testRuns.create(activeProject.id, {
        targetId: selectedTargetId,
        securityTestId: test.id,
      });

      setExecutionResult(res);
      if (onSuccess && res.testRun?.id) {
        onSuccess(res.testRun.id);
      }
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setExecuting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Execute Security Test"
      description={`Dispatching automated probe for ${test.name} against an authorized target.`}
      maxWidth="xl"
      footer={
        executionResult ? (
          <div className="flex items-center justify-between w-full">
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              Execution completed successfully.
            </span>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onClose();
                navigate(`/test-runs/${executionResult.testRun.id}`);
              }}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              View Test Run Results
            </Button>
          </div>
        ) : (
          <>
            <Button variant="outline" size="sm" onClick={onClose} disabled={executing}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={executing}
              disabled={!isTargetAuthorized}
              onClick={handleExecute}
              icon={<Play className="w-3.5 h-3.5" />}
            >
              Execute Probe Cycle
            </Button>
          </>
        )
      }
    >
      {error && <Alert type="error" message={error} onClose={() => setError(null)} className="mb-4" />}

      {executionResult ? (
        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Run Status
              </span>
              <StatusBadge status={executionResult.testRun.status} />
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {executionResult.result?.resultSummary || 'Test execution completed.'}
            </div>
            <div className="text-xs text-slate-500">
              Findings Generated:{' '}
              <strong className="text-slate-900 dark:text-slate-200">
                {executionResult.result?.findings?.length ?? 0}
              </strong>
            </div>
          </div>

          {executionResult.result?.executionLog?.messages && (
            <div>
              <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Execution Log Output
              </span>
              <pre className="p-3 rounded bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto max-h-48 border border-slate-800">
                {executionResult.result.executionLog.messages.join('\n')}
              </pre>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Test Definition Box */}
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                [{test.wstgId}] {test.name}
              </span>
              <SeverityBadge severity={test.defaultSeverity} />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {test.description}
            </p>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
              <span>Category: {test.category}</span>
              <span className="font-mono uppercase">{test.executionPolicy}</span>
            </div>
          </div>

          {/* Target Selection */}
          <div>
            <label
              htmlFor="targetSelect"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
            >
              Select Target Endpoint <span className="text-red-500">*</span>
            </label>
            {loadingTargets ? (
              <div className="h-9 bg-slate-100 dark:bg-slate-800 animate-pulse rounded" />
            ) : targets.length === 0 ? (
              <div className="p-3 rounded border border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-950/20 text-xs text-amber-700 dark:text-amber-400 flex items-center justify-between">
                <span>No targets defined in this project.</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onClose();
                    navigate('/targets');
                  }}
                  className="text-xs py-1"
                >
                  Create Target
                </Button>
              </div>
            ) : (
              <select
                id="targetSelect"
                value={selectedTargetId}
                onChange={(e) => setSelectedTargetId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
              >
                {targets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.url}) — [{t.authorizationStatus}]
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Target Status Warning */}
          {selectedTarget && (
            <div
              className={`p-3 rounded-lg border text-xs flex items-start gap-2.5 ${
                isTargetAuthorized
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
              }`}
            >
              {isTargetAuthorized ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                  <div>
                    <span className="font-semibold block">Target is Authorized</span>
                    <span>Ready for automated probe execution within defined scope boundaries.</span>
                  </div>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                  <div>
                    <span className="font-semibold block">Target Not Authorized</span>
                    <span>
                      Execution blocked. Target status is <strong>{selectedTarget.authorizationStatus}</strong>.
                      Update status on the Targets page to proceed.
                    </span>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
