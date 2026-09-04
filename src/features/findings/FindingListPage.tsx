import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bug,
  Filter,
  Search,
  RefreshCw,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Tag,
  Plus,
} from 'lucide-react';
import { useProjects } from '../../context/ProjectContext';
import { api } from '../../lib/api';
import { Finding, SeverityLevel, FindingStatus } from '../../types/frontend';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { TableWrapper, TableHead, TableBody, TableRow, TableCell, TableHeaderCell } from '../../components/ui/Table';
import { SeverityBadge, StatusBadge } from '../../components/ui/Badge';
import { UpdateFindingStatusModal } from './UpdateFindingStatusModal';
import { CreateFindingModal } from './CreateFindingModal';
import { EmptyState } from '../../components/feedback/EmptyState';
import { SkeletonTable } from '../../components/feedback/LoadingSkeleton';
import { formatDate } from '../../lib/formatting';
import { formatErrorMessage } from '../../lib/errors';
import { Alert } from '../../components/ui/Alert';

export function FindingListPage() {
  const { activeProject } = useProjects();
  const navigate = useNavigate();

  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedSeverity, setSelectedSeverity] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [statusModalFinding, setStatusModalFinding] = useState<Finding | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const loadFindings = useCallback(async () => {
    if (!activeProject) {
      setFindings([]);
      setLoading(false);
      return;
    }

    try {
      setRefreshing(true);
      const query: any = { limit: 100 };
      if (selectedSeverity !== 'ALL') query.severity = selectedSeverity;
      if (selectedStatus !== 'ALL') query.status = selectedStatus;

      const res = await api.findings.list(activeProject.id, query);
      setFindings(res.data || []);
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeProject, selectedSeverity, selectedStatus]);

  useEffect(() => {
    loadFindings();
  }, [loadFindings]);

  const filteredFindings = findings.filter((f) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      f.title.toLowerCase().includes(q) ||
      f.wstgId.toLowerCase().includes(q) ||
      f.affectedUrl.toLowerCase().includes(q) ||
      f.description.toLowerCase().includes(q)
    );
  });

  if (!activeProject) {
    return (
      <div className="py-6">
        <EmptyState
          icon={<Bug className="w-8 h-8" />}
          title="No Project Selected"
          description="Select an active project to view security findings."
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
              Vulnerabilities &amp; Findings
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {activeProject.name}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Confirmed flaws, misconfigurations, and evidence collected during testing.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={loadFindings}
            loading={refreshing}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setCreateModalOpen(true)}
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            Record Finding
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/reports')}
            className="text-xs"
          >
            Generate Report
          </Button>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search findings by title, WSTG identifier, URL..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
            <option value="INFORMATIONAL">Informational</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="FALSE_POSITIVE">False Positive</option>
          </select>
        </div>
      </div>

      {loading ? (
        <SkeletonTable rows={5} cols={6} />
      ) : filteredFindings.length === 0 ? (
        <EmptyState
          icon={<Bug className="w-8 h-8" />}
          title="No Security Findings Found"
          description={
            searchQuery || selectedSeverity !== 'ALL' || selectedStatus !== 'ALL'
              ? 'No findings matched your active filters.'
              : 'No vulnerabilities recorded for this project yet. Execute tests to inspect endpoints.'
          }
          actionLabel={
            searchQuery || selectedSeverity !== 'ALL' || selectedStatus !== 'ALL'
              ? 'Reset Filters'
              : 'Run Tests'
          }
          onAction={() => {
            if (searchQuery || selectedSeverity !== 'ALL' || selectedStatus !== 'ALL') {
              setSearchQuery('');
              setSelectedSeverity('ALL');
              setSelectedStatus('ALL');
            } else {
              navigate('/security-tests');
            }
          }}
        />
      ) : (
        <Card>
          <TableWrapper>
            <TableHead>
              <tr>
                <TableHeaderCell>Severity</TableHeaderCell>
                <TableHeaderCell>Vulnerability &amp; WSTG</TableHeaderCell>
                <TableHeaderCell>Affected Endpoint</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Discovered</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {filteredFindings.map((finding) => (
                <TableRow
                  key={finding.id}
                  onClick={() => navigate(`/findings/${finding.id}`)}
                  className="cursor-pointer"
                >
                  <TableCell>
                    <SeverityBadge severity={finding.severity} />
                  </TableCell>

                  <TableCell>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {finding.title}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 text-xs">
                      <span className="font-mono text-blue-600 dark:text-blue-400 font-semibold">
                        {finding.wstgId}
                      </span>
                      {finding.cvssScore && (
                        <span className="text-[11px] text-slate-400 font-mono">
                          CVSS: {finding.cvssScore}
                        </span>
                      )}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="font-mono text-xs text-slate-600 dark:text-slate-400 truncate max-w-xs">
                      {finding.affectedUrl}
                    </div>
                  </TableCell>

                  <TableCell>
                    <StatusBadge status={finding.status} />
                  </TableCell>

                  <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                    {formatDate(finding.createdAt)}
                  </TableCell>

                  <TableCell className="text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setStatusModalFinding(finding);
                        }}
                        className="text-xs py-1 px-2"
                      >
                        Update
                      </Button>
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </TableWrapper>
        </Card>
      )}

      <UpdateFindingStatusModal
        finding={statusModalFinding}
        isOpen={!!statusModalFinding}
        onClose={() => setStatusModalFinding(null)}
        onSuccess={(updated) => {
          setFindings((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
        }}
      />

      {activeProject && (
        <CreateFindingModal
          isOpen={createModalOpen}
          projectId={activeProject.id}
          onClose={() => setCreateModalOpen(false)}
          onSuccess={(newFinding) => {
            setFindings((prev) => [newFinding, ...prev]);
          }}
        />
      )}
    </div>
  );
}
