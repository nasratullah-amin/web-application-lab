import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Plus,
  RefreshCw,
  Download,
  ArrowRight,
  CheckCircle,
} from 'lucide-react';
import { useProjects } from '../../context/ProjectContext';
import { api } from '../../lib/api';
import { SecurityReport } from '../../types/frontend';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { TableWrapper, TableHead, TableBody, TableRow, TableCell, TableHeaderCell } from '../../components/ui/Table';
import { GenerateReportModal } from './GenerateReportModal';
import { EmptyState } from '../../components/feedback/EmptyState';
import { SkeletonTable } from '../../components/feedback/LoadingSkeleton';
import { formatDate } from '../../lib/formatting';
import { formatErrorMessage } from '../../lib/errors';
import { Alert } from '../../components/ui/Alert';

export function ReportListPage() {
  const { activeProject } = useProjects();
  const navigate = useNavigate();

  const [reports, setReports] = useState<SecurityReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generateModalOpen, setGenerateModalOpen] = useState(false);

  const loadReports = useCallback(async () => {
    if (!activeProject) {
      setReports([]);
      setLoading(false);
      return;
    }

    try {
      setRefreshing(true);
      const res = await api.reports.list(activeProject.id, 1, 50);
      setReports(res.data || []);
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeProject]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  if (!activeProject) {
    return (
      <div className="py-6">
        <EmptyState
          icon={<FileText className="w-8 h-8" />}
          title="No Project Selected"
          description="Select a security project to view or generate reports."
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
              Security Assessment Reports
            </h1>
            <span className="px-2 py-0.5 text-xs font-mono rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {activeProject.name}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Standardized technical and executive security assessment documentation.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={loadReports}
            loading={refreshing}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setGenerateModalOpen(true)}
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            Generate Report
          </Button>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {loading ? (
        <SkeletonTable rows={4} cols={5} />
      ) : reports.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-8 h-8" />}
          title="No Assessment Reports Generated"
          description="Compile finding summaries and technical evidence into an exportable vulnerability report."
          actionLabel="Generate First Report"
          onAction={() => setGenerateModalOpen(true)}
        />
      ) : (
        <Card>
          <TableWrapper>
            <TableHead>
              <tr>
                <TableHeaderCell>Report Title</TableHeaderCell>
                <TableHeaderCell>Methodology</TableHeaderCell>
                <TableHeaderCell>Format</TableHeaderCell>
                <TableHeaderCell>Findings Included</TableHeaderCell>
                <TableHeaderCell>Generated Date</TableHeaderCell>
                <TableHeaderCell className="text-right">Action</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {reports.map((report) => (
                <TableRow
                  key={report.id}
                  onClick={() => navigate(`/reports/${report.id}`)}
                  className="cursor-pointer"
                >
                  <TableCell>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {report.title}
                    </div>
                  </TableCell>

                  <TableCell className="text-xs text-slate-500">
                    {report.methodology}
                  </TableCell>

                  <TableCell>
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      .{report.format.toLowerCase()}
                    </span>
                  </TableCell>

                  <TableCell className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {report.findingsCount}
                  </TableCell>

                  <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                    {formatDate(report.createdAt)}
                  </TableCell>

                  <TableCell className="text-right">
                    <span className="text-xs text-blue-600 dark:text-blue-400 font-medium inline-flex items-center gap-1 hover:underline">
                      View Report
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </TableWrapper>
        </Card>
      )}

      {/* Generate Report Modal */}
      <GenerateReportModal
        projectId={activeProject.id}
        isOpen={generateModalOpen}
        onClose={() => setGenerateModalOpen(false)}
        onSuccess={(id) => {
          loadReports();
          navigate(`/reports/${id}`);
        }}
      />
    </div>
  );
}
