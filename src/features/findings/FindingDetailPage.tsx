import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bug,
  Globe,
  FileCode2,
  CheckCircle,
  AlertTriangle,
  ShieldAlert,
  ExternalLink,
  Code,
  FileText,
  Clock,
  Edit,
  Trash2,
} from 'lucide-react';
import { api } from '../../lib/api';
import { Finding, FindingStatus } from '../../types/frontend';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { SeverityBadge, StatusBadge } from '../../components/ui/Badge';
import { UpdateFindingStatusModal } from './UpdateFindingStatusModal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { Alert } from '../../components/ui/Alert';
import { formatDate } from '../../lib/formatting';
import { formatErrorMessage } from '../../lib/errors';

export function FindingDetailPage() {
  const { findingId } = useParams<{ findingId: string }>();
  const navigate = useNavigate();

  const [finding, setFinding] = useState<Finding | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!findingId) return;
    setLoading(true);
    api.findings
      .get(findingId)
      .then((res) => setFinding(res.finding))
      .catch((err) => setError(formatErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [findingId]);

  const handleConfirmDelete = async () => {
    if (!finding) return;
    try {
      setDeleting(true);
      await api.findings.delete(finding.id);
      setDeleteModalOpen(false);
      navigate('/findings');
    } catch (err) {
      setError(formatErrorMessage(err));
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-1/4 animate-pulse" />
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
      </div>
    );
  }

  if (!finding || error) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => navigate('/findings')} icon={<ArrowLeft className="w-4 h-4" />}>
          Back to Findings
        </Button>
        <Alert type="error" message={error || 'Finding was not found.'} />
      </div>
    );
  }

  const evidence = finding.evidence as any;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/findings')}
            icon={<ArrowLeft className="w-4 h-4" />}
            className="p-2"
          >
            <span className="sr-only">Back</span>
          </Button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <SeverityBadge severity={finding.severity} />
              <StatusBadge status={finding.status} />
              <span className="font-mono text-xs text-blue-600 dark:text-blue-400 font-semibold">
                [{finding.wstgId}]
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              {finding.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            id="updateTriageStatusBtn"
            variant="primary"
            size="sm"
            onClick={() => setStatusModalOpen(true)}
            icon={<Edit className="w-3.5 h-3.5" />}
          >
            Update Triage Status
          </Button>

          <Button
            id="deleteFindingBtn"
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

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardBody className="p-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Confidence Level
            </span>
            <span className="text-base font-bold text-slate-900 dark:text-slate-100 mt-1 block">
              {finding.confidence}
            </span>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              CVSS Severity Score
            </span>
            <span className="text-base font-bold text-slate-900 dark:text-slate-100 mt-1 block font-mono">
              {finding.cvssScore ? finding.cvssScore.toFixed(1) : 'Not Scored'}
            </span>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="p-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Identification Date
            </span>
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-1 block">
              {formatDate(finding.createdAt)}
            </span>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Vulnerability Description &amp; Scope"
          description="Analysis of identified defect and affected resource"
        />
        <CardBody className="space-y-4 text-sm">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Affected Endpoint URL
            </span>
            <a
              href={finding.affectedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1.5 break-all"
            >
              {finding.affectedUrl}
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Description &amp; Impact
            </span>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              {finding.description}
            </p>
          </div>

          {finding.remediation && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Remediation Guidance
              </span>
              <div className="p-3.5 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                {finding.remediation}
              </div>
            </div>
          )}

          {finding.references && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Security Standards &amp; References
              </span>
              <p className="text-xs font-mono text-slate-600 dark:text-slate-400">
                {finding.references}
              </p>
            </div>
          )}
        </CardBody>
      </Card>

      {evidence && (
        <Card>
          <CardHeader
            title={
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-slate-500" />
                <span>Security Evidence &amp; HTTP Transcript</span>
              </div>
            }
            description="Technical artifacts and raw request/response indicators captured by probe"
          />
          <CardBody className="space-y-4">
            {evidence.details && (
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                  Evidence Observation
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  {evidence.details}
                </p>
              </div>
            )}

            {evidence.request && (
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                  Probe HTTP Request
                </span>
                <pre className="p-3 rounded bg-slate-950 text-slate-200 font-mono text-xs overflow-x-auto border border-slate-800">
                  {`${evidence.request.method || 'GET'} ${evidence.request.url || finding.affectedUrl}`}
                  {evidence.request.headers &&
                    '\n' +
                      Object.entries(evidence.request.headers)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join('\n')}
                </pre>
              </div>
            )}

            {evidence.response && (
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                  Probe HTTP Response ({evidence.response.statusCode || '—'})
                </span>
                <pre className="p-3 rounded bg-slate-950 text-slate-200 font-mono text-xs overflow-x-auto border border-slate-800">
                  {evidence.response.headers &&
                    Object.entries(evidence.response.headers)
                      .map(([k, v]) => `${k}: ${v}`)
                      .join('\n')}
                  {evidence.response.bodySnippet && '\n\n' + evidence.response.bodySnippet}
                </pre>
              </div>
            )}

            {evidence.indicators && evidence.indicators.length > 0 && (
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                  Vulnerability Indicators
                </span>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {evidence.indicators.map((ind: string, idx: number) => (
                    <li key={idx} className="font-mono">
                      {ind}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardBody>
        </Card>
      )}

      <UpdateFindingStatusModal
        finding={finding}
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        onSuccess={(updated) => setFinding(updated)}
      />

      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Security Finding"
        message={`Are you sure you want to permanently delete finding "${finding.title}"? This cannot be undone.`}
        confirmText="Delete Finding"
        loading={deleting}
        isDestructive={true}
      />
    </div>
  );
}
