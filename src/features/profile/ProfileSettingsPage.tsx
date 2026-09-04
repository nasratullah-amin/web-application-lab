import React, { useState } from 'react';
import {
  User,
  Shield,
  KeyRound,
  Lock,
  Moon,
  Sun,
  Laptop,
  CheckCircle2,
  Calendar,
  Globe,
  Radio,
  FileCheck,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../lib/api';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { RoleBadge } from '../../components/ui/Badge';
import { Alert } from '../../components/ui/Alert';
import { formatErrorMessage } from '../../lib/errors';
import { formatDate } from '../../lib/formatting';

export function ProfileSettingsPage() {
  const { currentUser, logout, checkSession } = useAuth();
  const { theme, setTheme, actualTheme } = useTheme();

  const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
  const [nameLoading, setNameLoading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || displayName.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }

    try {
      setNameLoading(true);
      setError(null);
      setSuccess(null);
      await api.auth.updateProfile(displayName.trim());
      await checkSession();
      setSuccess('Display name updated successfully.');
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setNameLoading(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      setError('Please provide your current password and a new password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }

    try {
      setPasswordLoading(true);
      setError(null);
      setSuccess(null);
      await api.auth.changePassword(currentPassword, newPassword);
      setSuccess('Password updated successfully. All active sessions have been revoked for security. Redirecting to login...');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        logout();
      }, 1500);
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setPasswordLoading(false);
    }
  };

  if (!currentUser) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Account &amp; Security Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Identity management, cryptographic credentials, active session boundaries, and governance.
        </p>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      <Card>
        <CardHeader
          title="1. Identity &amp; Profile"
          description="Researcher public identity and registered account attributes"
        />
        <CardBody className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Display Name
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {currentUser.displayName}
              </span>
            </div>

            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Account Email
              </span>
              <span className="font-mono text-xs text-slate-800 dark:text-slate-200 truncate block">
                {currentUser.email}
              </span>
            </div>

            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Access Tier
              </span>
              <RoleBadge role={currentUser.role} />
            </div>

            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Account State
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {currentUser.status}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <form onSubmit={handleProfileUpdate} className="flex flex-col sm:flex-row gap-3 items-end max-w-lg">
              <div className="flex-1 w-full">
                <label
                  htmlFor="displayNameInput"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Update Display Name
                </label>
                <input
                  id="displayNameInput"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Enter researcher name"
                  minLength={2}
                  maxLength={64}
                />
              </div>
              <Button
                id="updateProfileBtn"
                type="submit"
                variant="primary"
                size="sm"
                loading={nameLoading}
              >
                Save Name
              </Button>
            </form>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="2. Authentication &amp; Credentials"
          description="Argon2id password rotation with cryptographic memory-hard security parameters"
        />
        <CardBody className="space-y-4">
          <div className="p-3 rounded bg-slate-50 dark:bg-slate-850/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
            <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-blue-500" />
              <span>Cryptographic Storage Configuration</span>
            </div>
            <p className="font-mono text-[11px] text-slate-500">
              Algorithm: Argon2id • Memory Cost: 65,536 KiB • Iterations: 3 • Parallelism: 4 • Salt: 16-byte cryptographically random CSPRNG.
            </p>
          </div>

          <form onSubmit={handlePasswordChange} className="space-y-3 max-w-md">
            <div>
              <label
                htmlFor="currPass"
                className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
              >
                Current Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  id="currPass"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="newPass"
                className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
              >
                New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="newPass"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-colors"
                />
              </div>
              <p className="text-[10px] text-slate-500 mt-1">Minimum 8 characters with high entropy.</p>
            </div>

            <div>
              <label
                htmlFor="confPass"
                className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="confPass"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-colors"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={passwordLoading}
            >
              Rotate Password
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="3. Interface Appearance"
          description="Display theme customization for security testing environments"
        />
        <CardBody>
          <div className="grid grid-cols-3 gap-3 max-w-md">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`p-3 rounded border text-xs font-medium flex flex-col items-center gap-2 transition-colors ${
                theme === 'dark'
                  ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-400'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>Dark Theme</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`p-3 rounded border text-xs font-medium flex flex-col items-center gap-2 transition-colors ${
                theme === 'light'
                  ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-400'
              }`}
            >
              <Sun className="w-4 h-4" />
              <span>Light Theme</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme('system')}
              className={`p-3 rounded border text-xs font-medium flex flex-col items-center gap-2 transition-colors ${
                theme === 'system'
                  ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-400'
              }`}
            >
              <Laptop className="w-4 h-4" />
              <span>System Default</span>
            </button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="4. Active Sessions &amp; Access Controls"
          description="Session boundary protections and CSRF enforcement"
        />
        <CardBody className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded bg-slate-50 dark:bg-slate-850/60 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Session Storage Mode
              </span>
              <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-500" />
                <span>HTTP-Only Encrypted Cookie</span>
              </div>
              <p className="text-slate-500 text-[11px]">
                SameSite=Lax • Secure Flag Active • Non-accessible to JavaScript DOM.
              </p>
            </div>

            <div className="p-3 rounded bg-slate-50 dark:bg-slate-850/60 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                CSRF Defense
              </span>
              <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <FileCheck className="w-3.5 h-3.5 text-blue-500" />
                <span>Double-Submit Token Guard</span>
              </div>
              <p className="text-slate-500 text-[11px]">
                Validated on all non-safe HTTP mutations (POST, PUT, PATCH, DELETE).
              </p>
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="5. Role Permissions &amp; Capabilities"
          description="System operations authorized for your current role assignment"
        />
        <CardBody className="p-0">
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            <div className="px-5 py-3 flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                  Project &amp; Scope Creation
                </span>
                <span className="text-slate-500 text-[11px]">
                  Initialize research repositories and configure target scopes
                </span>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                Granted
              </span>
            </div>

            <div className="px-5 py-3 flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                  Target Authorization &amp; Verification
                </span>
                <span className="text-slate-500 text-[11px]">
                  Authorize hosts for active probing and verify RFC 2606 rules
                </span>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                Granted
              </span>
            </div>

            <div className="px-5 py-3 flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                  Automated Security Test Execution
                </span>
                <span className="text-slate-500 text-[11px]">
                  Execute WSTG automated probes against authorized targets
                </span>
              </div>
              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
                Granted
              </span>
            </div>

            <div className="px-5 py-3 flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                  Audit Log Inspection
                </span>
                <span className="text-slate-500 text-[11px]">
                  Access immutable system audit trail of all actions
                </span>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                  currentUser.role === 'ADMIN' || currentUser.role === 'RESEARCHER'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {currentUser.role === 'ADMIN' || currentUser.role === 'RESEARCHER'
                  ? 'Granted'
                  : 'Restricted to Admin/Researcher'}
              </span>
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="5. System & Developer Information"
          description="Application build, engineering attribution, and environment specifications"
        />
        <CardBody className="p-0">
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
            <div className="px-5 py-3 flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                  Lead Developer
                </span>
                <span className="text-slate-500 text-[11px]">
                  Software engineer and security researcher
                </span>
              </div>
              <span className="font-medium text-slate-900 dark:text-slate-100 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60 px-2.5 py-1 rounded">
                Nasrat Khan
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                  Application Platform
                </span>
                <span className="text-slate-500 text-[11px]">
                  WebSec Research &amp; Testing Lab
                </span>
              </div>
              <span className="font-mono text-slate-600 dark:text-slate-400">
                WEBSEC LAB
              </span>
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
