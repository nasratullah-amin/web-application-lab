import React, { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { Finding, FindingStatus } from '../../types/frontend';
import { api } from '../../lib/api';
import { formatErrorMessage } from '../../lib/errors';
import { StatusBadge } from '../../components/ui/Badge';

interface UpdateFindingStatusModalProps {
  finding: Finding | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updated: Finding) => void;
}

export function UpdateFindingStatusModal({
  finding,
  isOpen,
  onClose,
  onSuccess,
}: UpdateFindingStatusModalProps) {
  const [status, setStatus] = useState<FindingStatus>(finding?.status || 'OPEN');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (finding) {
      setStatus(finding.status);
      setError(null);
    }
  }, [finding]);

  if (!finding) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      const res = await api.findings.updateStatus(finding.id, status);
      onSuccess(res.finding);
      onClose();
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const statuses: { value: FindingStatus; label: string; desc: string }[] = [
    { value: 'OPEN', label: 'Open', desc: 'Newly discovered, awaiting verification.' },
    { value: 'CONFIRMED', label: 'Confirmed', desc: 'Vulnerability verified by security analyst.' },
    { value: 'IN_PROGRESS', label: 'In Progress', desc: 'Remediation is actively underway.' },
    { value: 'RESOLVED', label: 'Resolved', desc: 'Fix deployed and verified by re-testing.' },
    { value: 'FALSE_POSITIVE', label: 'False Positive', desc: 'Reported issue determined to be non-exploitable or intended behavior.' },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Update Vulnerability Status"
      description={`Triage and track remediation lifecycle for finding: ${finding.title}`}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" loading={loading} onClick={handleSubmit}>
            Save Status
          </Button>
        </>
      }
    >
      {error && <Alert type="error" message={error} onClose={() => setError(null)} className="mb-4" />}

      <form onSubmit={handleSubmit} className="space-y-3">
        {statuses.map((item) => (
          <label
            key={item.value}
            className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
              status === item.value
                ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850'
            }`}
          >
            <input
              type="radio"
              name="findingStatus"
              value={item.value}
              checked={status === item.value}
              onChange={() => setStatus(item.value)}
              className="mt-1 text-blue-600 focus:ring-blue-500"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {item.label}
                </span>
                <StatusBadge status={item.value} />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {item.desc}
              </p>
            </div>
          </label>
        ))}
      </form>
    </Modal>
  );
}
