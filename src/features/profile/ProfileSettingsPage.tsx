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
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../lib/api';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { RoleBadge } from '../../components/ui/Badge';
import { Alert } from '../../components/ui/Alert';
import { formatErrorMessage } from '../../lib/errors';

export function ProfileSettingsPage() {
  const { currentUser, logout, checkSession } = useAuth();
  const { theme, setTheme, actualTheme } = useTheme();

  // Profile state
  const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
  const [nameLoading, setNameLoading] = useState(false);

  // Password state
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
      setSuccess('Password changed successfully. Your session remains secure.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(formatErrorMessage(err));
    } finally {
      setPasswordLoading(false);
    }
  };

  if (!currentUser) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Researcher Profile &amp; Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Identity governance, session security, and display preferences.
        </p>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {/* Profile Overview */}
      <Card>
        <CardHeader
          title="Security Identity"
          description="Authentication credentials and access tier"
        />
        <CardBody className="space-y-4 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Display Name
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {currentUser.displayName}
              </span>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Identity Email
              </span>
              <span className="font-mono text-xs text-slate-800 dark:text-slate-200">
                {currentUser.email}
              </span>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Role Assignment
              </span>
              <RoleBadge role={currentUser.role} />
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                Account Status
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {currentUser.status}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <form onSubmit={handleProfileUpdate} className="flex flex-col sm:flex-row gap-3 items-end">
              <div className="flex-1 w-full">
                <label
                  htmlFor="displayNameInput"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1"
                >
                  Update Display Name
                </label>
                <input
                  id="displayNameInput"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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

      {/* Theme Settings */}
      <Card>
        <CardHeader
          title="Interface Appearance"
          description="Display theme customization"
        />
        <CardBody>
          <div className="grid grid-cols-3 gap-3 max-w-md">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`p-3 rounded-lg border text-xs font-medium flex flex-col items-center gap-2 transition-colors ${
                theme === 'dark'
                  ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-400'
              }`}
            >
              <Moon className="w-5 h-5" />
              <span>Dark Theme</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`p-3 rounded-lg border text-xs font-medium flex flex-col items-center gap-2 transition-colors ${
                theme === 'light'
                  ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-400'
              }`}
            >
              <Sun className="w-5 h-5" />
              <span>Light Theme</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme('system')}
              className={`p-3 rounded-lg border text-xs font-medium flex flex-col items-center gap-2 transition-colors ${
                theme === 'system'
                  ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-400'
              }`}
            >
              <Laptop className="w-5 h-5" />
              <span>System</span>
            </button>
          </div>
        </CardBody>
      </Card>

      {/* Password Change */}
      <Card>
        <CardHeader
          title="Change Password"
          description="Argon2id password rotation with unique cryptographically secure salts"
        />
        <CardBody>
          <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
            <div>
              <label
                htmlFor="currPass"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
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
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="newPass"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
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
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Minimum 8 characters.</p>
            </div>

            <div>
              <label
                htmlFor="confPass"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1"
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
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={passwordLoading}
            >
              Update Password
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
