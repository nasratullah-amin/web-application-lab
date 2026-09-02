import React, { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { ReportFormat } from '../../types/frontend';
import { api } from '../../lib/api';
import { formatErrorMessage } from '../../lib/errors';
import { FileText, Download } from 'lucide-react';

interface GenerateReportModalProps {
  projectId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (reportId: string) => void;
}

export function GenerateReportModal({
  projectId,
  isOpen,
  onClose,
  onSuccess,
}: GenerateReportModalProps) {
  const [title, setTitle] = useState('');
  const [methodology, setMethodology] = useState('OWASP Web Security Testing Guide (WSTG v4.2)');
  const [format, setFormat] = useState<ReportFormat>('MARKDOWN');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Report Title is required.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await api.reports.create(projectId, {
        title: title.trim(),
        methodology: methodology.trim(),
        format,
      });

      setTitle('');
      onClose();
      onSuccess(res.report.id);
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Generate Security Assessment Report"
      description="Compile current vulnerability findings, executive metrics, and remediation guidance."
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" loading={loading} onClick={handleSubmit}>
            Generate Security Report
          </Button>
        </>
      }
    >
      {error && <Alert type="error" message={error} onClose={() => setError(null)} className="mb-4" />}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="reportTitle"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
          >
            Report Title <span className="text-red-500">*</span>
          </label>
          <input
            id="reportTitle"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Q3 Web Application Security Assessment"
            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          />
        </div>

        <div>
          <label
            htmlFor="methodology"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
          >
            Testing Methodology
          </label>
          <input
            id="methodology"
            type="text"
            value={methodology}
            onChange={(e) => setMethodology(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
            Output Format
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['MARKDOWN', 'JSON', 'HTML'] as ReportFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormat(fmt)}
                className={`p-2.5 rounded border text-xs font-mono text-center transition-colors ${
                  format === fmt
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 font-bold'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-400'
                }`}
              >
                .{fmt.toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}
