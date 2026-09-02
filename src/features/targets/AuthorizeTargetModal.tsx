import React, { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { formatErrorMessage } from '../../lib/errors';
import { api } from '../../lib/api';
import { Target, AuthorizationStatus } from '../../types/frontend';
import { ShieldCheck, ShieldAlert, AlertTriangle, Scale } from 'lucide-react';

interface AuthorizeTargetModalProps {
  target: Target | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function AuthorizeTargetModal({
  target,
  isOpen,
  onClose,
  onSuccess,
}: AuthorizeTargetModalProps) {
  const [status, setStatus] = useState<AuthorizationStatus>(
    target?.authorizationStatus || 'AUTHORIZED'
  );
  const [scope, setScope] = useState(target?.authorizedScope || '');
  const [notes, setNotes] = useState(target?.notes || '');
  const [confirmedLiability, setConfirmedLiability] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Synchronize state when target changes
  React.useEffect(() => {
    if (target) {
      setStatus(target.authorizationStatus);
      setScope(target.authorizedScope || '');
      setNotes(target.notes || '');
      setConfirmedLiability(false);
      setError(null);
    }
  }, [target]);

  if (!target) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (status === 'AUTHORIZED' && !confirmedLiability) {
      setError('You must confirm that you have explicit written authorization for this endpoint.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await api.targets.updateAuthorization(target.id, {
        authorizationStatus: status,
        authorizedScope: scope.trim() || undefined,
        notes: notes.trim() || undefined,
      });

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
      title="Target Authorization &amp; Scope Review"
      description={`Update the regulatory and execution authorization status for ${target.name}.`}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant={status === 'AUTHORIZED' ? 'primary' : status === 'REVOKED' ? 'danger' : 'secondary'}
            size="sm"
            loading={loading}
            onClick={handleSubmit}
          >
            Apply Authorization Policy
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

      {/* Legal & Compliance Notice */}
      <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 mb-4 text-xs text-amber-800 dark:text-amber-300 space-y-2">
        <div className="flex items-center gap-2 font-semibold">
          <Scale className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span>Computer Fraud &amp; Abuse Legal Boundary</span>
        </div>
        <p className="leading-relaxed">
          Testing against systems without explicit, documented authorization is prohibited.
          The Security Engine verifies authorization status and enforces strict SSRF protections
          before transmitting probes.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
            Authorization Status
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setStatus('AUTHORIZED')}
              className={`p-2.5 rounded border text-xs font-medium flex flex-col items-center gap-1.5 transition-colors ${
                status === 'AUTHORIZED'
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>AUTHORIZED</span>
            </button>

            <button
              type="button"
              onClick={() => setStatus('PENDING')}
              className={`p-2.5 rounded border text-xs font-medium flex flex-col items-center gap-1.5 transition-colors ${
                status === 'PENDING'
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>PENDING</span>
            </button>

            <button
              type="button"
              onClick={() => setStatus('REVOKED')}
              className={`p-2.5 rounded border text-xs font-medium flex flex-col items-center gap-1.5 transition-colors ${
                status === 'REVOKED'
                  ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>REVOKED</span>
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="authScope"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
          >
            Authorized Scope Boundaries
          </label>
          <input
            id="authScope"
            type="text"
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            placeholder="e.g., Strictly https://example.com/api/* (Excludes third-party SSO)"
            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          />
        </div>

        <div>
          <label
            htmlFor="authNotes"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
          >
            Authorization Notes &amp; Engagement Reference
          </label>
          <textarea
            id="authNotes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., SOW Ref #SEC-2026-902, authorized by CISO office."
            className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          />
        </div>

        {status === 'AUTHORIZED' && (
          <div className="pt-2">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmedLiability}
                onChange={(e) => setConfirmedLiability(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed select-none">
                I certify that I possess explicit, written permission from the system owner to
                conduct automated vulnerability assessments against <strong>{target.url}</strong>.
              </span>
            </label>
          </div>
        )}
      </form>
    </Modal>
  );
}
