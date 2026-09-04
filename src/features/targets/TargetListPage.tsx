import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Crosshair,
  Plus,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  Play,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  FileCode2,
} from 'lucide-react';
import { useProjects } from '../../context/ProjectContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { Target } from '../../types/frontend';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { TableWrapper, TableHead, TableBody, TableRow, TableCell, TableHeaderCell } from '../../components/ui/Table';
import { AuthorizationBadge } from '../../components/ui/Badge';
import { CreateTargetModal } from './CreateTargetModal';
import { AuthorizeTargetModal } from './AuthorizeTargetModal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { EmptyState } from '../../components/feedback/EmptyState';
import { Alert } from '../../components/ui/Alert';
import { SkeletonTable } from '../../components/feedback/LoadingSkeleton';
import { formatDate } from '../../lib/formatting';
import { formatErrorMessage } from '../../lib/errors';

export function TargetListPage() {
  const { activeProject, projects } = useProjects();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [targets, setTargets] = useState<Target[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [targetToAuthorize, setTargetToAuthorize] = useState<Target | null>(null);
  const [targetToDelete, setTargetToDelete] = useState<Target | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const canManage = currentUser?.role === 'ADMIN' || currentUser?.role === 'RESEARCHER';

  const loadTargets = useCallback(async () => {
    if (!activeProject) {
      setTargets([]);
      setLoading(false);
      return;
    }

    try {
      setRefreshing(true);
      const res = await api.targets.list(activeProject.id, 1, 100);
      setTargets(res.data || []);
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeProject]);

  useEffect(() => {
    loadTargets();
  }, [loadTargets]);

  const handleDelete = (target: Target) => {
    setTargetToDelete(target);
  };

  const handleConfirmDelete = async () => {
    if (!targetToDelete) return;
    try {
      setDeletingId(targetToDelete.id);
      setError(null);
      await api.targets.delete(targetToDelete.id);
      setSuccess(`Target "${targetToDelete.name}" removed from scope.`);
      setTargetToDelete(null);
      await loadTargets();
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  if (!activeProject) {
    return (
      <div className="py-6">
        <EmptyState
          icon={<Crosshair className="w-8 h-8" />}
          title="No Project Selected"
          description="Please select or create a security project to manage targets."
          actionLabel="View Projects"
          onAction={() => navigate('/projects')}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Assessment Targets
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {activeProject.name}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Registered endpoints, host scopes, and authorization boundaries.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={loadTargets}
            loading={refreshing}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>

          {canManage && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setCreateModalOpen(true)}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Target
            </Button>
          )}
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {loading ? (
        <SkeletonTable rows={4} cols={5} />
      ) : targets.length === 0 ? (
        <EmptyState
          icon={<Crosshair className="w-8 h-8" />}
          title="No Targets Defined for this Project"
          description="Register an API endpoint or web application to begin executing security assessments."
          actionLabel={canManage ? 'Add Target' : undefined}
          onAction={() => setCreateModalOpen(true)}
        />
      ) : (
        <Card>
          <TableWrapper>
            <TableHead>
              <tr>
                <TableHeaderCell>Target Endpoint</TableHeaderCell>
                <TableHeaderCell>Tier / Env</TableHeaderCell>
                <TableHeaderCell>Authorization</TableHeaderCell>
                <TableHeaderCell>Scope Boundaries</TableHeaderCell>
                <TableHeaderCell>Registered</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {targets.map((target) => (
                <TableRow key={target.id}>
                  <TableCell>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      <span>{target.name}</span>
                    </div>
                    <a
                      href={target.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-mono mt-0.5 break-all"
                    >
                      {target.url}
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </TableCell>

                  <TableCell>
                    <span className="px-2 py-0.5 text-xs font-medium rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      {target.environment}
                    </span>
                  </TableCell>

                  <TableCell>
                    <AuthorizationBadge status={target.authorizationStatus} />
                  </TableCell>

                  <TableCell className="text-xs text-slate-500 max-w-xs truncate">
                    {target.authorizedScope || 'Full Host'}
                  </TableCell>

                  <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                    {formatDate(target.createdAt)}
                  </TableCell>

                  <TableCell className="text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => navigate(`/security-tests?targetId=${target.id}`)}
                        disabled={target.authorizationStatus !== 'AUTHORIZED'}
                        title={
                          target.authorizationStatus === 'AUTHORIZED'
                            ? 'Run security test'
                            : 'Target must be AUTHORIZED to run security tests'
                        }
                        icon={<Play className="w-3 h-3" />}
                        className="text-xs py-1 px-2"
                      >
                        Test
                      </Button>

                      {canManage && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setTargetToAuthorize(target)}
                          className="text-xs py-1 px-2"
                        >
                          Auth Status
                        </Button>
                      )}

                      {canManage && (
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={deletingId === target.id}
                          onClick={() => handleDelete(target)}
                          className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1.5"
                          aria-label="Delete target"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </TableWrapper>
        </Card>
      )}

      <CreateTargetModal
        isOpen={createModalOpen}
        projectId={activeProject.id}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={() => loadTargets()}
      />

      <AuthorizeTargetModal
        target={targetToAuthorize}
        isOpen={!!targetToAuthorize}
        onClose={() => setTargetToAuthorize(null)}
        onSuccess={() => loadTargets()}
      />

      <ConfirmModal
        isOpen={!!targetToDelete}
        onClose={() => setTargetToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Remove Assessment Target"
        message={`Are you sure you want to remove target "${targetToDelete?.name}"? Past test runs and findings will be preserved.`}
        confirmText="Remove Target"
        loading={!!deletingId}
        isDestructive={true}
      />
    </div>
  );
}
