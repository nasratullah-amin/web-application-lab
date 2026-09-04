import React, { useState, useEffect } from 'react';
import { Bug, Plus, ShieldAlert } from 'lucide-react';
import { api } from '../../lib/api';
import { Target, Finding, SeverityLevel, FindingStatus } from '../../types/frontend';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { formatErrorMessage } from '../../lib/errors';

interface CreateFindingModalProps {
  isOpen: boolean;
  projectId: string;
  onClose: () => void;
  onSuccess: (finding: Finding) => void;
  targets?: Target[];
}

export function CreateFindingModal({
  isOpen,
  projectId,
  onClose,
  onSuccess,
  targets: initialTargets,
}: CreateFindingModalProps) {
  const [targets, setTargets] = useState<Target[]>(initialTargets || []);
  const [loadingTargets, setLoadingTargets] = useState(false);

  const [targetId, setTargetId] = useState('');
  const [title, setTitle] = useState('');
  const [wstgId, setWstgId] = useState('WSTG-INPV-01');
  const [severity, setSeverity] = useState<SeverityLevel>('MEDIUM');
  const [confidence, setConfidence] = useState<'CERTAIN' | 'FIRM' | 'TENTATIVE'>('FIRM');
  const [cvssScore, setCvssScore] = useState<string>('5.3');
  const [affectedUrl, setAffectedUrl] = useState('');
  const [description, setDescription] = useState('');
  const [remediation, setRemediation] = useState('');
  const [status, setStatus] = useState<FindingStatus>('OPEN');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && projectId) {
      if (!initialTargets || initialTargets.length === 0) {
        setLoadingTargets(true);
        api.targets
          .list(projectId, 1, 100)
          .then((res) => {
            const list = res.data || [];
            setTargets(list);
            if (list.length > 0 && !targetId) {
              setTargetId(list[0].id);
              if (list[0].url) setAffectedUrl(list[0].url);
            }
          })
          .catch(() => {})
          .finally(() => setLoadingTargets(false));
      } else {
        setTargets(initialTargets);
        if (initialTargets.length > 0 && !targetId) {
          setTargetId(initialTargets[0].id);
          if (initialTargets[0].url) setAffectedUrl(initialTargets[0].url);
        }
      }
    }
  }, [isOpen, projectId, initialTargets]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !targetId) {
      setError('Please select an assessment target.');
      return;
    }

    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }

    if (description.trim().length < 5) {
      setError('Detailed description must be at least 5 characters.');
      return;
    }

    let parsedCvss: number | undefined;
    if (cvssScore) {
      parsedCvss = parseFloat(cvssScore);
      if (isNaN(parsedCvss) || parsedCvss < 0 || parsedCvss > 10) {
        setError('CVSS Score must be a number between 0.0 and 10.0');
        return;
      }
    }

    let cleanUrl: string | undefined = affectedUrl.trim() || undefined;
    if (cleanUrl && !cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
      setError('Affected URL must start with http:// or https://');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // In database schema, SeverityLevel is INFO, LOW, MEDIUM, HIGH, CRITICAL
      const dbSeverity = (severity === 'INFORMATIONAL' ? 'INFO' : severity) as SeverityLevel;

      const res = await api.findings.create(projectId, {
        targetId,
        title: title.trim(),
        description: description.trim(),
        severity: dbSeverity,
        confidence,
        cvssScore: parsedCvss,
        wstgId: wstgId.trim() || 'WSTG-GEN-01',
        affectedUrl: cleanUrl,
        remediation: remediation.trim() || undefined,
        status,
      });

      onSuccess(res.finding);
      onClose();
      // Reset form
      setTitle('');
      setDescription('');
      setRemediation('');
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
      title="Record Vulnerability Finding"
      description="Document a confirmed vulnerability or security flaw linked to an authorized target."
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Assessment Target *
            </label>
            <select
              value={targetId}
              onChange={(e) => {
                setTargetId(e.target.value);
                const selected = targets.find((t) => t.id === e.target.value);
                if (selected?.url) setAffectedUrl(selected.url);
              }}
              disabled={loading || loadingTargets}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              {targets.length === 0 ? (
                <option value="">No targets available in this project</option>
              ) : (
                targets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.environment}) - {t.url}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              WSTG Identifier
            </label>
            <input
              type="text"
              value={wstgId}
              onChange={(e) => setWstgId(e.target.value)}
              placeholder="e.g. WSTG-INPV-01, WSTG-ATHZ-04"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Finding Title *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Insecure Direct Object Reference on User Record API"
            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Severity Level *
            </label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="CRITICAL">CRITICAL</option>
              <option value="HIGH">HIGH</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="LOW">LOW</option>
              <option value="INFO">INFORMATIONAL</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Confidence
            </label>
            <select
              value={confidence}
              onChange={(e) => setConfidence(e.target.value as any)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="CERTAIN">CERTAIN</option>
              <option value="FIRM">FIRM</option>
              <option value="TENTATIVE">TENTATIVE</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              CVSS v3.1 Score
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="10"
              value={cvssScore}
              onChange={(e) => setCvssScore(e.target.value)}
              placeholder="0.0 - 10.0"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Affected Endpoint / URL
          </label>
          <input
            type="url"
            value={affectedUrl}
            onChange={(e) => setAffectedUrl(e.target.value)}
            placeholder="https://example.com/api/v1/resource"
            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Vulnerability Details &amp; Steps to Reproduce *
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the vulnerability mechanics, observed payloads, and technical impact..."
            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Remediation Guidance
          </label>
          <textarea
            rows={2}
            value={remediation}
            onChange={(e) => setRemediation(e.target.value)}
            placeholder="Recommended architectural patches, input validations, or header configurations..."
            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <Button variant="outline" size="sm" onClick={onClose} disabled={loading} type="button">
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="submit"
            loading={loading}
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            Record Finding
          </Button>
        </div>
      </form>
    </Modal>
  );
}
