import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderGit2,
  Plus,
  Trash2,
  CheckCircle2,
  ExternalLink,
  Calendar,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { useProjects } from '../../context/ProjectContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { TableWrapper, TableHead, TableBody, TableRow, TableCell, TableHeaderCell } from '../../components/ui/Table';
import { CreateProjectModal } from './CreateProjectModal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { EmptyState } from '../../components/feedback/EmptyState';
import { Alert } from '../../components/ui/Alert';
import { formatDate } from '../../lib/formatting';
import { formatErrorMessage } from '../../lib/errors';

export function ProjectListPage() {
  const { projects, selectedProjectId, setSelectedProjectId, refreshProjects } = useProjects();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<{ id: string; name: string } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const canManage = currentUser?.role === 'ADMIN' || currentUser?.role === 'RESEARCHER';

  const handleDelete = (id: string, name: string) => {
    setProjectToDelete({ id, name });
  };

  const handleConfirmDelete = async () => {
    if (!projectToDelete) return;

    try {
      setDeletingId(projectToDelete.id);
      setError(null);
      await api.projects.delete(projectToDelete.id);
      setSuccess(`Project "${projectToDelete.name}" successfully deleted.`);
      setProjectToDelete(null);
      await refreshProjects();
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Security Projects
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage assessment boundaries, target authorizations, and vulnerability records.
          </p>
        </div>

        {canManage && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => setCreateModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            New Project
          </Button>
        )}
      </div>

      {error && (
        <Alert type="error" message={error} onClose={() => setError(null)} />
      )}
      {success && (
        <Alert type="success" message={success} onClose={() => setSuccess(null)} />
      )}

      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderGit2 className="w-8 h-8" />}
          title="No Assessment Projects Created"
          description="Create your first security project to define targets and execute standardized WSTG test suites."
          actionLabel={canManage ? 'Create Project' : undefined}
          onAction={() => setCreateModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((project) => {
            const isSelected = project.id === selectedProjectId;
            return (
              <Card
                key={project.id}
                className={`flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'ring-2 ring-blue-500 border-transparent shadow-md'
                    : 'hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <CardBody className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div
                        onClick={() => navigate(`/projects/${project.id}`)}
                        className="flex items-center gap-2 cursor-pointer group"
                      >
                        <div className="w-7 h-7 rounded bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                          <FolderGit2 className="w-4 h-4" />
                        </div>
                        <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate max-w-[180px] group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          {project.name}
                        </h3>
                      </div>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle2 className="w-3 h-3" />
                          Active Scope
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[32px] mt-2">
                      {project.description || 'No specific description provided.'}
                    </p>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(project.createdAt)}
                      </span>
                      {project._count?.targets !== undefined && (
                        <span className="font-mono">
                          {project._count.targets} Targets
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <Button
                      variant={isSelected ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedProjectId(project.id)}
                      className="text-xs flex-1"
                    >
                      {isSelected ? 'Active Scope' : 'Set as Active'}
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate(`/targets?project=${project.id}`)}
                      title="View targets for this project"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Button>

                    {canManage && (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={deletingId === project.id}
                        onClick={() => handleDelete(project.id, project.name)}
                        className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1.5"
                        aria-label="Delete project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      <CreateProjectModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={() => refreshProjects()}
      />

      <ConfirmModal
        isOpen={!!projectToDelete}
        onClose={() => setProjectToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Security Project"
        message={`Are you sure you want to delete project "${projectToDelete?.name}"? All associated targets, runs, and findings will be removed. This cannot be undone.`}
        confirmText="Delete Project"
        loading={!!deletingId}
        isDestructive={true}
      />
    </div>
  );
}
