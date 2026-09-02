import React, { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { formatErrorMessage } from '../../lib/errors';
import { api } from '../../lib/api';
import { TargetEnvironment } from '../../types/frontend';
import { ShieldAlert, Globe, Info } from 'lucide-react';

interface CreateTargetModalProps {
  isOpen: boolean;
  projectId: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export function CreateTargetModal({ isOpen, projectId, onClose, onSuccess }: CreateTargetModalProps) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [environment, setEnvironment] = useState<TargetEnvironment>('LAB');
  const [authorizedScope, setAuthorizedScope] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) {
      setError('Target Name and Target URL are required.');
      return;
    }

    try {
      // Validate URL format
      new URL(url.trim());
    } catch {
      setError('Target URL must be a valid HTTP or HTTPS address.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await api.targets.create(projectId, {
        name: name.trim(),
        url: url.trim(),
        environment,
        authorizedScope: authorizedScope.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      setName('');
      setUrl('');
      setAuthorizedScope('');
      setNotes('');
      onClose();
      if (onSuccess) onSuccess();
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
      title="Add Security Testing Target"
      description="Define a target endpoint within this project's testing scope."
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" loading={loading} onClick={handleSubmit}>
            Register Target
          </Button>
        </>
      }
    >
      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError(null)}
          className="mb-4"
        />
      )}

      <div className="mb-4 p-3 rounded bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 text-xs text-blue-800 dark:text-blue-300 flex items-start gap-2">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Targets default to <strong>PENDING</strong> status upon creation. You must explicitly certify
          authorization before the Security Engine will execute tests.
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="targetName"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
          >
            Target Identifier / Name <span className="text-red-500">*</span>
          </label>
          <input
            id="targetName"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., API Gateway - Staging"
            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          />
        </div>

        <div>
          <label
            htmlFor="targetUrl"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
          >
            Target URL <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Globe className="w-4 h-4" />
            </div>
            <input
              id="targetUrl"
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            SSRF Guard strictly blocks private IP addresses (127.0.0.1, 10.0.0.0/8, 169.254.169.254).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="environment"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
            >
              Environment Tier
            </label>
            <select
              id="environment"
              value={environment}
              onChange={(e) => setEnvironment(e.target.value as TargetEnvironment)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
            >
              <option value="LAB">LAB</option>
              <option value="DEVELOPMENT">DEVELOPMENT</option>
              <option value="STAGING">STAGING</option>
              <option value="PRODUCTION">PRODUCTION</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="authorizedScope"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
            >
              Authorized Scope (Paths/Hosts)
            </label>
            <input
              id="authorizedScope"
              type="text"
              value={authorizedScope}
              onChange={(e) => setAuthorizedScope(e.target.value)}
              placeholder="e.g., example.com/*"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="notes"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
          >
            Target Notes &amp; Context
          </label>
          <textarea
            id="notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Security testing parameters, points of contact, or rate limits..."
            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          />
        </div>
      </form>
    </Modal>
  );
}
