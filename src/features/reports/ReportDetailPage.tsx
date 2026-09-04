import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Copy,
  Check,
  FileText,
  Calendar,
  Layers,
  Trash2,
} from 'lucide-react';
import { api } from '../../lib/api';
import { SecurityReport } from '../../types/frontend';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { formatDate } from '../../lib/formatting';
import { formatErrorMessage } from '../../lib/errors';

export function ReportDetailPage() {
  const { reportId } = useParams<{ reportId: string }>();
  const navigate = useNavigate();

  const [report, setReport] = useState<SecurityReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);

  useEffect(() => {
    if (!reportId) return;
    setLoading(true);
    api.reports
      .get(reportId)
      .then((res) => setReport(res.report))
      .catch((err) => setError(formatErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [reportId]);

  const handleConfirmDelete = async () => {
    if (!report) return;
    try {
      setDeleting(true);
      await api.reports.delete(report.id);
      setDeleteModalOpen(false);
      navigate('/reports');
    } catch (err) {
      setError(formatErrorMessage(err));
      setDeleting(false);
    }
  };

  const handleCopy = () => {
    if (!report?.content) return;
    navigator.clipboard.writeText(report.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!report?.content) return;
    const ext = report.format === 'JSON' ? 'json' : report.format === 'HTML' ? 'html' : 'md';
    const mime =
      report.format === 'JSON'
        ? 'application/json'
        : report.format === 'HTML'
        ? 'text/html'
        : 'text/markdown';

    const blob = new Blob([report.content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `security-report-${report.id.slice(-8)}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-1/4 animate-pulse" />
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
      </div>
    );
  }

  if (!report || error) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => navigate('/reports')} icon={<ArrowLeft className="w-4 h-4" />}>
          Back to Reports
        </Button>
        <Alert type="error" message={error || 'Report could not be found.'} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/reports')}
            icon={<ArrowLeft className="w-4 h-4" />}
            className="p-2"
          >
            <span className="sr-only">Back</span>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {report.title}
              </h1>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                .{report.format.toLowerCase()}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {report.methodology} • {formatDate(report.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopy}
            icon={copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          >
            {copied ? 'Copied' : 'Copy'}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleDownload}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            Download Report
          </Button>

          <Button
            id="deleteReportBtn"
            variant="danger"
            size="sm"
            onClick={() => setDeleteModalOpen(true)}
            loading={deleting}
            icon={<Trash2 className="w-3.5 h-3.5" />}
          >
            Delete
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader
          title={
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-500" />
              <span>Compiled Assessment Artifact</span>
            </div>
          }
          description={`Format: ${report.format} • Findings Analyzed: ${report.findingsCount}`}
        />
        <CardBody className="p-0">
          <pre className="p-6 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed overflow-x-auto whitespace-pre-wrap max-h-[70vh]">
            {report.content || 'No compiled content available.'}
          </pre>
        </CardBody>
      </Card>

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Security Report"
        message={`Are you sure you want to permanently delete report "${report.title}"? This cannot be undone.`}
        confirmText="Delete Report"
        loading={deleting}
        isDestructive={true}
      />
    </div>
  );
}
