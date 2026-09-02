import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  FolderGit2,
  Crosshair,
  PlayCircle,
  Bug,
  FileText,
  Files,
  Plus,
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
  Trash2,
  Calendar,
  Layers,
  Check,
  Activity,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useProjects } from '../../context/ProjectContext';
import { api } from '../../lib/api';
import {
  Project,
  Target,
  TestRun,
  Finding,
  SecurityReport,
  FileAsset,
} from '../../types/frontend';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge, SeverityBadge, AuthorizationBadge } from '../../components/ui/Badge';
import { Alert } from '../../components/ui/Alert';
import { TableWrapper, TableHead, TableBody, TableRow, TableCell, TableHeaderCell } from '../../components/ui/Table';
import { EmptyState } from '../../components/feedback/EmptyState';
import { formatDate, formatDuration, formatBytes } from '../../lib/formatting';
import { formatErrorMessage } from '../../lib/errors';
import { CreateTargetModal } from '../targets/CreateTargetModal';
import { AuthorizeTargetModal } from '../targets/AuthorizeTargetModal';

type DetailTab = 'targets' | 'runs' | 'findings' | 'reports' | 'files';

export function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { activeProject, setSelectedProjectId } = useProjects();

  const [project, setProject] = useState<Project | null>(null);
  const [targets, setTargets] = useState<Target[]>([]);
  const [runs, setRuns] = useState<TestRun[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [reports, setReports] = useState<SecurityReport[]>([]);
  const [files, setFiles] = useState<FileAsset[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('targets');

  // Modals
  const [createTargetOpen, setCreateTargetOpen] = useState(false);
  const [authorizingTarget, setAuthorizingTarget] = useState<Target | null>(null);

  const loadProjectData = useCallback(async () => {
    if (!projectId) return;
    try {
      setLoading(true);
      setError(null);

      // Load project
      const projRes = await api.projects.get(projectId);
      setProject(projRes.project);

      // Parallel fetch sub-resources for this project
      const [tRes, rRes, fRes, repRes, fileRes] = await Promise.allSettled([
        api.targets.list(projectId),
        api.testRuns.list(projectId, 1, 30),
        api.findings.list(projectId, { limit: 50 }),
        api.reports.list(projectId, 1, 20),
        api.files.list(projectId),
      ]);

      if (tRes.status === 'fulfilled') setTargets(tRes.value.data || []);
      if (rRes.status === 'fulfilled') setRuns(rRes.value.data || []);
      if (fRes.status === 'fulfilled') setFindings(fRes.value.data || []);
      if (repRes.status === 'fulfilled') setReports(repRes.value.data || []);
      if (fileRes.status === 'fulfilled') setFiles(fileRes.value.assets || []);
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadProjectData();
  }, [loadProjectData]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-1/4 animate-pulse" />
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
      </div>
    );
  }

  if (!project || error) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => navigate('/projects')} icon={<ArrowLeft className="w-4 h-4" />}>
          Back to Projects
        </Button>
        <Alert type="error" message={error || 'Project could not be found.'} />
      </div>
    );
  }

  const isCurrentActive = activeProject?.id === project.id;
  const canManage = currentUser?.role === 'ADMIN' || currentUser?.role === 'RESEARCHER';

  return (
    <div className="space-y-6">
      {/* Back and Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/projects')}
            icon={<ArrowLeft className="w-4 h-4" />}
            className="p-2"
          >
            <span className="sr-only">Back</span>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {project.name}
              </h1>
              <StatusBadge status={project.status} />
              {isCurrentActive && (
                <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  Active Scope
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Created {formatDate(project.createdAt)} • Status: {project.status || 'ACTIVE'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isCurrentActive && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedProjectId(project.id)}
              icon={<Layers className="w-3.5 h-3.5 text-blue-500" />}
            >
              Set as Active Scope
            </Button>
          )}

          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/test-runner')}
            icon={<PlayCircle className="w-3.5 h-3.5" />}
          >
            Launch Test
          </Button>
        </div>
      </div>

      {project.description && (
        <p className="text-sm text-slate-700 dark:text-slate-300 max-w-3xl leading-relaxed">
          {project.description}
        </p>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div
          onClick={() => setActiveTab('targets')}
          className={`p-3.5 rounded-lg border cursor-pointer transition-colors ${
            activeTab === 'targets'
              ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium">
            <Crosshair className="w-3.5 h-3.5 text-blue-500" />
            <span>Targets</span>
          </div>
          <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">
            {targets.length}
          </div>
        </div>

        <div
          onClick={() => setActiveTab('runs')}
          className={`p-3.5 rounded-lg border cursor-pointer transition-colors ${
            activeTab === 'runs'
              ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium">
            <PlayCircle className="w-3.5 h-3.5 text-purple-500" />
            <span>Test Runs</span>
          </div>
          <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">
            {runs.length}
          </div>
        </div>

        <div
          onClick={() => setActiveTab('findings')}
          className={`p-3.5 rounded-lg border cursor-pointer transition-colors ${
            activeTab === 'findings'
              ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium">
            <Bug className="w-3.5 h-3.5 text-rose-500" />
            <span>Findings</span>
          </div>
          <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">
            {findings.length}
          </div>
        </div>

        <div
          onClick={() => setActiveTab('reports')}
          className={`p-3.5 rounded-lg border cursor-pointer transition-colors ${
            activeTab === 'reports'
              ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium">
            <FileText className="w-3.5 h-3.5 text-amber-500" />
            <span>Reports</span>
          </div>
          <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">
            {reports.length}
          </div>
        </div>

        <div
          onClick={() => setActiveTab('files')}
          className={`p-3.5 rounded-lg border cursor-pointer transition-colors ${
            activeTab === 'files'
              ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
          }`}
        >
          <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium">
            <Files className="w-3.5 h-3.5 text-indigo-500" />
            <span>Evidence</span>
          </div>
          <div className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">
            {files.length}
          </div>
        </div>
      </div>

      {/* Tabs View */}
      <div>
        {/* Tab 1: Scope Targets */}
        {activeTab === 'targets' && (
          <Card>
            <CardHeader
              title={`Authorized Scope Targets (${targets.length})`}
              description="Hosts and environments permitted for vulnerability testing under this project"
              action={
                canManage ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCreateTargetOpen(true)}
                    icon={<Plus className="w-3.5 h-3.5" />}
                  >
                    Add Target
                  </Button>
                ) : undefined
              }
            />
            {targets.length === 0 ? (
              <CardBody>
                <EmptyState
                  icon={<Crosshair className="w-8 h-8" />}
                  title="No Targets Defined"
                  description="Register web applications, APIs, or staging hosts to probe."
                  actionLabel={canManage ? 'Add First Target' : undefined}
                  onAction={canManage ? () => setCreateTargetOpen(true) : undefined}
                />
              </CardBody>
            ) : (
              <TableWrapper>
                <TableHead>
                  <tr>
                    <TableHeaderCell>Target Name</TableHeaderCell>
                    <TableHeaderCell>URL / Endpoint</TableHeaderCell>
                    <TableHeaderCell>Environment</TableHeaderCell>
                    <TableHeaderCell>Authorization State</TableHeaderCell>
                    <TableHeaderCell className="text-right">Actions</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {targets.map((target) => (
                    <TableRow key={target.id}>
                      <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
                        {target.name}
                      </TableCell>
                      <TableCell>
                        <a
                          href={target.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                        >
                          {target.url}
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </TableCell>
                      <TableCell className="text-xs uppercase text-slate-500 font-mono">
                        {target.environment}
                      </TableCell>
                      <TableCell>
                        <AuthorizationBadge status={target.authorizationStatus} />
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {canManage && target.authorizationStatus !== 'AUTHORIZED' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setAuthorizingTarget(target)}
                              className="text-xs py-1"
                            >
                              Authorize
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedProjectId(project.id);
                              navigate('/test-runner');
                            }}
                            className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            Probe
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </TableWrapper>
            )}
          </Card>
        )}

        {/* Tab 2: Test Runs */}
        {activeTab === 'runs' && (
          <Card>
            <CardHeader
              title={`Test Runs Execution History (${runs.length})`}
              description="Chronological log of automated WSTG probes launched against this project"
              action={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setSelectedProjectId(project.id);
                    navigate('/test-runner');
                  }}
                  icon={<PlayCircle className="w-3.5 h-3.5" />}
                >
                  Launch Probe
                </Button>
              }
            />
            {runs.length === 0 ? (
              <CardBody>
                <EmptyState
                  icon={<PlayCircle className="w-8 h-8" />}
                  title="No Test Runs Executed"
                  description="Run automated tests from the WSTG catalog to identify vulnerabilities."
                />
              </CardBody>
            ) : (
              <TableWrapper>
                <TableHead>
                  <tr>
                    <TableHeaderCell>Run ID</TableHeaderCell>
                    <TableHeaderCell>Security Test</TableHeaderCell>
                    <TableHeaderCell>Target</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell>Duration</TableHeaderCell>
                    <TableHeaderCell>Started</TableHeaderCell>
                    <TableHeaderCell className="text-right">Action</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {runs.map((run) => (
                    <TableRow
                      key={run.id}
                      onClick={() => navigate(`/test-runs/${run.id}`)}
                      className="cursor-pointer"
                    >
                      <TableCell className="font-mono text-xs text-slate-500">
                        #{run.id.slice(-8)}
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold text-slate-900 dark:text-slate-100 text-xs">
                          {run.securityTest?.name || run.securityTestId}
                        </div>
                        <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400">
                          {run.securityTest?.wstgId}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-slate-600 dark:text-slate-400 truncate max-w-xs">
                        {run.target?.url || run.targetId}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={run.status} />
                      </TableCell>
                      <TableCell className="font-mono text-xs text-slate-500">
                        {formatDuration(run.executionLog?.durationMs)}
                      </TableCell>
                      <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(run.startedAt || run.createdAt)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <span className="text-xs text-blue-600 dark:text-blue-400 font-medium hover:underline">
                          View Log
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </TableWrapper>
            )}
          </Card>
        )}

        {/* Tab 3: Findings */}
        {activeTab === 'findings' && (
          <Card>
            <CardHeader
              title={`Security Findings (${findings.length})`}
              description="Flaws and misconfigurations identified on targets in this project"
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/reports')}
                  className="text-xs"
                >
                  Compile Report
                </Button>
              }
            />
            {findings.length === 0 ? (
              <CardBody>
                <EmptyState
                  icon={<Bug className="w-8 h-8" />}
                  title="Zero Findings Recorded"
                  description="No vulnerabilities or policy deviations logged for this project."
                />
              </CardBody>
            ) : (
              <TableWrapper>
                <TableHead>
                  <tr>
                    <TableHeaderCell>Severity</TableHeaderCell>
                    <TableHeaderCell>Title &amp; WSTG</TableHeaderCell>
                    <TableHeaderCell>Affected Endpoint</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell>Discovered</TableHeaderCell>
                    <TableHeaderCell className="text-right">Action</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {findings.map((f) => (
                    <TableRow
                      key={f.id}
                      onClick={() => navigate(`/findings/${f.id}`)}
                      className="cursor-pointer"
                    >
                      <TableCell>
                        <SeverityBadge severity={f.severity} />
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold text-slate-900 dark:text-slate-100 text-xs">
                          {f.title}
                        </div>
                        <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400">
                          {f.wstgId}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-slate-600 dark:text-slate-400 truncate max-w-xs">
                        {f.affectedUrl}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={f.status} />
                      </TableCell>
                      <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(f.createdAt)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <span className="text-xs text-blue-600 dark:text-blue-400 font-medium hover:underline">
                          Inspect
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </TableWrapper>
            )}
          </Card>
        )}

        {/* Tab 4: Reports */}
        {activeTab === 'reports' && (
          <Card>
            <CardHeader
              title={`Security Reports (${reports.length})`}
              description="Generated vulnerability assessments and executive summaries"
            />
            {reports.length === 0 ? (
              <CardBody>
                <EmptyState
                  icon={<FileText className="w-8 h-8" />}
                  title="No Reports Generated"
                  description="Export finding summaries into Markdown, HTML, or JSON."
                  actionLabel="Generate Report"
                  onAction={() => navigate('/reports')}
                />
              </CardBody>
            ) : (
              <TableWrapper>
                <TableHead>
                  <tr>
                    <TableHeaderCell>Title</TableHeaderCell>
                    <TableHeaderCell>Methodology</TableHeaderCell>
                    <TableHeaderCell>Format</TableHeaderCell>
                    <TableHeaderCell>Findings</TableHeaderCell>
                    <TableHeaderCell>Created</TableHeaderCell>
                    <TableHeaderCell className="text-right">Action</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {reports.map((rep) => (
                    <TableRow
                      key={rep.id}
                      onClick={() => navigate(`/reports/${rep.id}`)}
                      className="cursor-pointer"
                    >
                      <TableCell className="font-semibold text-slate-900 dark:text-slate-100 text-xs">
                        {rep.title}
                      </TableCell>
                      <TableCell className="text-xs text-slate-500">
                        {rep.methodology}
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          .{rep.format.toLowerCase()}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs font-semibold">
                        {rep.findingsCount}
                      </TableCell>
                      <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(rep.createdAt)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <span className="text-xs text-blue-600 dark:text-blue-400 font-medium hover:underline">
                          View
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </TableWrapper>
            )}
          </Card>
        )}

        {/* Tab 5: Evidence Files */}
        {activeTab === 'files' && (
          <Card>
            <CardHeader
              title={`Evidence Artifacts (${files.length})`}
              description="Proof of vulnerability files and HTTP session captures"
            />
            {files.length === 0 ? (
              <CardBody>
                <EmptyState
                  icon={<Files className="w-8 h-8" />}
                  title="No Files Uploaded"
                  description="Upload proof-of-concept scripts or screenshots."
                  actionLabel="Upload Evidence"
                  onAction={() => {
                    setSelectedProjectId(project.id);
                    navigate('/files');
                  }}
                />
              </CardBody>
            ) : (
              <TableWrapper>
                <TableHead>
                  <tr>
                    <TableHeaderCell>Filename</TableHeaderCell>
                    <TableHeaderCell>SHA-256 Hash</TableHeaderCell>
                    <TableHeaderCell>Size</TableHeaderCell>
                    <TableHeaderCell>Uploaded</TableHeaderCell>
                    <TableHeaderCell className="text-right">Download</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {files.map((file) => (
                    <TableRow key={file.id}>
                      <TableCell className="font-medium text-slate-900 dark:text-slate-100 text-xs">
                        {file.originalFilename}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-slate-500 truncate max-w-xs">
                        {file.sha256Hash}
                      </TableCell>
                      <TableCell className="text-xs font-mono text-slate-500">
                        {formatBytes(file.sizeBytes)}
                      </TableCell>
                      <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(file.createdAt)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <a
                          href={api.files.downloadUrl(file.id)}
                          download={file.originalFilename}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Download
                        </a>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </TableWrapper>
            )}
          </Card>
        )}
      </div>

      {/* Create Target Modal */}
      {createTargetOpen && (
        <CreateTargetModal
          projectId={project.id}
          isOpen={createTargetOpen}
          onClose={() => setCreateTargetOpen(false)}
          onSuccess={() => {
            setCreateTargetOpen(false);
            loadProjectData();
          }}
        />
      )}

      {/* Authorize Target Modal */}
      {authorizingTarget && (
        <AuthorizeTargetModal
          target={authorizingTarget}
          isOpen={!!authorizingTarget}
          onClose={() => setAuthorizingTarget(null)}
          onSuccess={() => {
            setAuthorizingTarget(null);
            loadProjectData();
          }}
        />
      )}
    </div>
  );
}
