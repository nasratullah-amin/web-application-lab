import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Bug,
  FileText,
  Terminal,
  Layers,
  Lock,
  Unlock,
  Server,
  Activity,
  Database,
  RefreshCw,
  Play,
  Search,
  Users,
  LogOut,
  LogIn,
  ExternalLink,
  Copy,
  Plus,
  Trash2,
  Filter,
  Clock,
  Radio,
  FileCode2,
  Check,
  AlertCircle
} from 'lucide-react';
import { api } from './api';

interface User {
  id: string;
  email: string;
  displayName: string;
  role: string;
  status: string;
}

interface Project {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  targets?: Target[];
}

interface Target {
  id: string;
  projectId: string;
  name: string;
  url: string;
  environment: string;
  authorizationStatus: 'AUTHORIZED' | 'PENDING' | 'REVOKED';
  authorizedScope?: string;
  notes?: string;
}

interface SecurityTest {
  id: string;
  name: string;
  category: string;
  wstgId: string;
  defaultSeverity: string;
  executionPolicy: string;
  description: string;
  enabled: boolean;
}

interface Finding {
  id: string;
  title: string;
  description: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  confidence: string;
  wstgId: string;
  affectedUrl: string;
  status: 'OPEN' | 'CONFIRMED' | 'IN_PROGRESS' | 'RESOLVED' | 'FALSE_POSITIVE';
  evidence?: any;
  remediation?: string;
  references?: string;
  createdAt: string;
}

interface AuditLog {
  id: string;
  action: string;
  performedByEmail: string;
  performedByRole: string;
  ipAddress?: string;
  outcome: string;
  details?: any;
  createdAt: string;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [systemHealth, setSystemHealth] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'projects' | 'tests' | 'findings' | 'reports' | 'audit' | 'lab'>('overview');

  // App Data
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [targets, setTargets] = useState<Target[]>([]);
  const [tests, setTests] = useState<SecurityTest[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [reports, setReports] = useState<any[]>([]);

  // UI States
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [activeFinding, setActiveFinding] = useState<Finding | null>(null);
  const [activeReport, setActiveReport] = useState<any | null>(null);
  const [copiedText, setCopiedText] = useState(false);

  // Form states
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [newTargetName, setNewTargetName] = useState('');
  const [newTargetUrl, setNewTargetUrl] = useState('');
  const [selectedTestId, setSelectedTestId] = useState('');
  const [selectedTargetId, setSelectedTargetId] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('ALL');

  const showNotification = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4500);
  };

  // 1. Initial Health & Session Check
  const checkSession = useCallback(async () => {
    try {
      setAuthLoading(true);
      const healthData = await api.health();
      setSystemHealth(healthData);

      const meData = await api.auth.me();
      if (meData?.user) {
        setCurrentUser(meData.user);
      }
    } catch {
      // Not logged in or anonymous
      setCurrentUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // 2. Load Tests Catalog
  const loadCatalog = useCallback(async () => {
    try {
      const res = await api.securityTests.list();
      if (res?.data) {
        setTests(res.data);
        if (res.data.length > 0 && !selectedTestId) {
          setSelectedTestId(res.data[0].id);
        }
      }
    } catch (err: any) {
      console.error('Failed to load tests catalog:', err);
    }
  }, [selectedTestId]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  // 3. Load Projects
  const loadProjects = useCallback(async () => {
    if (!currentUser) return;
    try {
      const res = await api.projects.list();
      const list = res?.data || [];
      setProjects(list);
      if (list.length > 0 && !selectedProjectId) {
        setSelectedProjectId(list[0].id);
      }
    } catch (err: any) {
      console.error('Failed to load projects:', err);
    }
  }, [currentUser, selectedProjectId]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  // 4. Load Project Specifics (Targets, Findings, Reports)
  const loadProjectData = useCallback(async (projectId: string) => {
    if (!projectId || !currentUser) return;
    try {
      const [targetsRes, findingsRes, reportsRes] = await Promise.all([
        api.targets.list(projectId),
        api.findings.list(projectId),
        api.reports.list(projectId),
      ]);
      setTargets(targetsRes?.data || []);
      setFindings(findingsRes?.data || []);
      setReports(reportsRes?.data || []);

      if (targetsRes?.data?.length > 0) {
        setSelectedTargetId(targetsRes.data[0].id);
      }
    } catch (err: any) {
      console.error('Failed to load project targets/findings:', err);
    }
  }, [currentUser]);

  useEffect(() => {
    if (selectedProjectId) {
      loadProjectData(selectedProjectId);
    }
  }, [selectedProjectId, loadProjectData]);

  // 5. Load Audit Logs (for Admin/Researcher)
  const loadAuditLogs = useCallback(async () => {
    if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'RESEARCHER')) return;
    try {
      const res = await api.auditLogs.list();
      setAuditLogs(res?.data || []);
    } catch (err: any) {
      console.error('Failed to load audit logs:', err);
    }
  }, [currentUser]);

  useEffect(() => {
    if (activeTab === 'audit') {
      loadAuditLogs();
    }
  }, [activeTab, loadAuditLogs]);

  // Quick Login as Seeded Role
  const handleQuickLogin = async (email: string, pass: string) => {
    setLoadingAction(`login-${email}`);
    try {
      const res = await api.auth.login(email, pass);
      setCurrentUser(res.user);
      showNotification('success', `Signed in as ${res.user.displayName} (${res.user.role})`);
      await loadProjects();
    } catch (err: any) {
      showNotification('error', err.message || 'Login failed');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleLogout = async () => {
    try {
      await api.auth.logout();
      setCurrentUser(null);
      setProjects([]);
      setTargets([]);
      setFindings([]);
      showNotification('success', 'Logged out successfully');
    } catch (err: any) {
      showNotification('error', err.message || 'Logout failed');
    }
  };

  // Seed Quick Lab Environment
  const handleRunLabDemo = async () => {
    if (!currentUser) {
      showNotification('error', 'Please select a role or log in first');
      return;
    }
    setLoadingAction('demo');
    try {
      // 1. Create or use existing demo project
      let targetProjectId = selectedProjectId;
      let project = projects.find((p) => p.name === 'OWASP WSTG Lab Verification');

      if (!project) {
        const pRes = await api.projects.create({
          name: 'OWASP WSTG Lab Verification',
          description: 'Ethical vulnerability audit against the internal safe lab node',
        });
        const createdProject: Project = pRes.data;
        project = createdProject;
        setProjects((prev) => [createdProject, ...prev]);
        setSelectedProjectId(createdProject.id);
        targetProjectId = createdProject.id;
      }

      // 2. Create and Authorize Lab Target
      const labUrl = `${window.location.origin}/api/lab/target-app`;
      const tRes = await api.targets.create(targetProjectId, {
        name: 'Safe Lab Node (Express/Ubuntu)',
        url: labUrl,
        environment: 'LAB',
        authorizedScope: 'Scope: /api/lab/target-app*',
        notes: 'Pre-authorized internal test target for security verification demonstrations',
      });
      const target = tRes.data;

      // Authorize scope
      await api.targets.authorize(target.id, {
        authorizationStatus: 'AUTHORIZED',
        authorizedScope: 'Scope: /api/lab/target-app*',
      });

      // 3. Execute WSTG Tests sequentially
      const testIds = ['WSTG-CONF-07', 'WSTG-INFO-02', 'WSTG-CONF-05', 'WSTG-SESS-02', 'WSTG-APIT-01', 'WSTG-CONF-08'];
      for (const tId of testIds) {
        try {
          await api.testRuns.run(targetProjectId, {
            targetId: target.id,
            securityTestId: tId,
          });
        } catch {
          // Continue with next
        }
      }

      // Reload project state
      await loadProjectData(targetProjectId);
      setActiveTab('findings');
      showNotification('success', 'Lab demo run completed! Check the identified findings below.');
    } catch (err: any) {
      showNotification('error', err.message || 'Failed to complete lab run');
    } finally {
      setLoadingAction(null);
    }
  };

  // Create Project
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    setLoadingAction('create-project');
    try {
      const res = await api.projects.create({
        name: newProjectName.trim(),
        description: newProjectDesc.trim(),
      });
      setProjects((prev) => [res.data, ...prev]);
      setSelectedProjectId(res.data.id);
      setNewProjectName('');
      setNewProjectDesc('');
      showNotification('success', `Project "${res.data.name}" created`);
    } catch (err: any) {
      showNotification('error', err.message);
    } finally {
      setLoadingAction(null);
    }
  };

  // Add Target
  const handleAddTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || !newTargetName.trim() || !newTargetUrl.trim()) return;
    setLoadingAction('add-target');
    try {
      const res = await api.targets.create(selectedProjectId, {
        name: newTargetName.trim(),
        url: newTargetUrl.trim(),
        environment: 'LAB',
        authorizedScope: `Domain: ${newTargetUrl.trim()}`,
      });
      setTargets((prev) => [...prev, res.data]);
      setNewTargetName('');
      setNewTargetUrl('');
      showNotification('success', `Target added. Remember to authorize it before launching tests.`);
    } catch (err: any) {
      showNotification('error', err.message);
    } finally {
      setLoadingAction(null);
    }
  };

  // Toggle Target Authorization
  const handleToggleTargetAuth = async (target: Target) => {
    const nextStatus = target.authorizationStatus === 'AUTHORIZED' ? 'REVOKED' : 'AUTHORIZED';
    setLoadingAction(`auth-${target.id}`);
    try {
      const res = await api.targets.authorize(target.id, {
        authorizationStatus: nextStatus,
        authorizedScope: target.authorizedScope || target.url,
      });
      setTargets((prev) => prev.map((t) => (t.id === target.id ? res.data : t)));
      showNotification('success', `Target ${nextStatus === 'AUTHORIZED' ? 'authorized' : 'authorization revoked'}`);
    } catch (err: any) {
      showNotification('error', err.message);
    } finally {
      setLoadingAction(null);
    }
  };

  // Launch Single Test Run
  const handleRunTest = async (testId: string, targetId: string) => {
    if (!selectedProjectId) {
      showNotification('error', 'Select a project first');
      return;
    }
    setLoadingAction(`run-${testId}`);
    try {
      const res = await api.testRuns.run(selectedProjectId, {
        targetId,
        securityTestId: testId,
      });
      await loadProjectData(selectedProjectId);
      showNotification('success', `Test completed: ${res.data.resultSummary || 'Execution successful'}`);
    } catch (err: any) {
      showNotification('error', err.message || 'Execution error');
    } finally {
      setLoadingAction(null);
    }
  };

  // Update Finding Status
  const handleUpdateFindingStatus = async (findingId: string, newStatus: string) => {
    try {
      const res = await api.findings.updateStatus(findingId, newStatus);
      setFindings((prev) => prev.map((f) => (f.id === findingId ? res.data : f)));
      if (activeFinding?.id === findingId) {
        setActiveFinding(res.data);
      }
      showNotification('success', `Finding status changed to ${newStatus}`);
    } catch (err: any) {
      showNotification('error', err.message);
    }
  };

  // Generate Report
  const handleGenerateReport = async () => {
    if (!selectedProjectId) return;
    setLoadingAction('gen-report');
    try {
      const res = await api.reports.create(selectedProjectId, {
        title: `Security Audit Report - ${new Date().toLocaleDateString()}`,
        methodology: 'OWASP Web Security Testing Guide (WSTG v4.2) safe testing methodology.',
        format: 'MARKDOWN',
      });
      setReports((prev) => [res.data, ...prev]);
      setActiveReport(res.data);
      showNotification('success', 'Security Audit Report generated!');
    } catch (err: any) {
      showNotification('error', err.message);
    } finally {
      setLoadingAction(null);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  const filteredFindings = findings.filter((f) => {
    if (filterSeverity === 'ALL') return true;
    return f.severity === filterSeverity;
  });

  const highCount = findings.filter((f) => f.severity === 'HIGH').length;
  const medCount = findings.filter((f) => f.severity === 'MEDIUM').length;
  const lowCount = findings.filter((f) => f.severity === 'LOW').length;
  const infoCount = findings.filter((f) => f.severity === 'INFO').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      {/* Top Telemetry & Header Bar */}
      <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md sticky top-0 z-40 px-4 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-950/50 border border-cyan-400/30">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold text-white tracking-tight">
                  WebAppSec Lab
                </h1>
                <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800/60 font-mono">
                  WSTG v4.2 Engine
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Authorized Web Application Security Research &amp; Verification Environment
              </p>
            </div>
          </div>

          {/* Engine Status & Role Bar */}
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
            {/* System Health Badge */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-slate-900 border border-slate-800 text-xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-slate-300 font-medium">API 3000</span>
              <span className="text-slate-500">|</span>
              <span className="text-slate-400 font-mono text-[11px]">
                {systemHealth?.database?.mode === 'postgres_pglite' ? 'PostgreSQL' : 'InMemory Fallback'}
              </span>
            </div>

            {/* Authentication State */}
            {currentUser ? (
              <div className="flex items-center gap-2">
                <div className="px-3 py-1 rounded-md bg-slate-800/80 border border-slate-700 flex items-center gap-2 text-xs">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      currentUser.role === 'ADMIN'
                        ? 'bg-rose-500'
                        : currentUser.role === 'RESEARCHER'
                        ? 'bg-cyan-500'
                        : 'bg-emerald-500'
                    }`}
                  />
                  <span className="font-semibold text-slate-200">{currentUser.displayName}</span>
                  <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-slate-900 text-slate-400 border border-slate-700">
                    {currentUser.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
                  title="Log out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400">Quick Test Role:</span>
                <button
                  onClick={() => handleQuickLogin('admin@lab.internal', 'AdminSecurePass123!')}
                  disabled={authLoading || !!loadingAction}
                  className="px-2.5 py-1 rounded bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800/50 transition-colors font-medium"
                >
                  Admin
                </button>
                <button
                  onClick={() => handleQuickLogin('researcher@lab.internal', 'ResearcherPass123!')}
                  disabled={authLoading || !!loadingAction}
                  className="px-2.5 py-1 rounded bg-cyan-950/60 hover:bg-cyan-900 text-cyan-300 border border-cyan-800/50 transition-colors font-medium"
                >
                  Researcher
                </button>
                <button
                  onClick={() => handleQuickLogin('analyst@lab.internal', 'AnalystPass123!')}
                  disabled={authLoading || !!loadingAction}
                  className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors font-medium"
                >
                  Analyst
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Global Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-2 text-xs font-medium border-b flex items-center justify-between transition-all ${
            feedback.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-800 text-emerald-300'
              : 'bg-rose-950/80 border-rose-800 text-rose-300'
          }`}
        >
          <div className="max-w-7xl mx-auto w-full flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
            )}
            <span>{feedback.message}</span>
          </div>
        </div>
      )}

      {/* Main App Container */}
      <div className="max-w-7xl mx-auto w-full px-4 lg:px-8 py-6 flex-1 flex flex-col">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 mb-6 gap-3">
          <nav className="flex items-center gap-1 sm:gap-2">
            {[
              { id: 'overview', label: 'Overview & Guard', icon: Activity },
              { id: 'projects', label: 'Projects & Targets', icon: Layers },
              { id: 'tests', label: 'WSTG Tests', icon: ShieldCheck },
              { id: 'findings', label: `Findings (${findings.length})`, icon: Bug },
              { id: 'reports', label: 'Audit Reports', icon: FileText },
              { id: 'audit', label: 'Audit Trail', icon: Clock },
              { id: 'lab', label: 'Ethical Lab Node', icon: Terminal },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Project Quick Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Active Project:</span>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded px-2.5 py-1 focus:outline-none focus:border-cyan-500"
            >
              {projects.length === 0 ? (
                <option value="">No projects found</option>
              ) : (
                projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        {/* TAB 1: OVERVIEW & SYSTEM TELEMETRY */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Action Hero Banner */}
            <div className="rounded-xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-cyan-950/40 border border-slate-800 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-800/80 text-cyan-400 text-xs font-mono">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Strict RFC &amp; WSTG Boundary Controls</span>
                </div>
                <h2 className="text-xl font-bold text-white tracking-tight">
                  OWASP Web Security Testing Engine
                </h2>
                <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
                  Engineered with an automated SSRF defense filter, cryptographic HMAC CSRF tokens, strict RBAC authorization, and non-destructive active probes aligned with OWASP WSTG v4.2 methodology.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
                <button
                  onClick={handleRunLabDemo}
                  disabled={loadingAction === 'demo'}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-medium text-sm shadow-lg shadow-cyan-950/80 border border-cyan-400/20 transition-all disabled:opacity-50"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>{loadingAction === 'demo' ? 'Executing Lab Run...' : 'Launch Lab Demonstration'}</span>
                </button>
              </div>
            </div>

            {/* Metrics Bento Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                  <span>WSTG Tests Catalog</span>
                  <Shield className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="text-2xl font-bold text-white">{tests.length} Standard Checks</div>
                <div className="text-[11px] text-slate-500 mt-1">Headers, Cookies, Method Tampering, SSRF</div>
              </div>

              <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                  <span>Active Scope Targets</span>
                  <Server className="w-4 h-4 text-blue-400" />
                </div>
                <div className="text-2xl font-bold text-white">{targets.length} Endpoints</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {targets.filter((t) => t.authorizationStatus === 'AUTHORIZED').length} Authorized for testing
                </div>
              </div>

              <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                  <span>Identified Vulnerabilities</span>
                  <Bug className="w-4 h-4 text-rose-400" />
                </div>
                <div className="text-2xl font-bold text-white">{findings.length} Findings</div>
                <div className="flex items-center gap-2 text-[11px] mt-1 font-mono">
                  <span className="text-rose-400">{highCount} High</span>
                  <span className="text-amber-400">{medCount} Med</span>
                  <span className="text-blue-400">{lowCount} Low</span>
                </div>
              </div>

              <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
                  <span>Defense Subsystem</span>
                  <Lock className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-bold text-emerald-400">Enforced</div>
                <div className="text-[11px] text-slate-500 mt-1">SSRF Guard + CSRF HMAC + Argon2id</div>
              </div>
            </div>

            {/* Security Architecture & Safeguards Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-lg bg-slate-900/40 border border-slate-800/80 p-4 space-y-2">
                <div className="flex items-center gap-2 text-cyan-400 font-semibold text-sm">
                  <Shield className="w-4 h-4" />
                  <span>Outbound SSRF Shield</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Strictly validates URLs before any outbound probe. Blocks RFC 1918 private subnets (10/8, 172.16/12, 192.168/16), loopback addresses (127/8), and cloud metadata services (169.254.169.254).
                </p>
                <div className="text-[11px] text-slate-500 font-mono bg-slate-950 p-2 rounded border border-slate-800">
                  Status: ACTIVE (Policy: Zero Internal Probing)
                </div>
              </div>

              <div className="rounded-lg bg-slate-900/40 border border-slate-800/80 p-4 space-y-2">
                <div className="flex items-center gap-2 text-blue-400 font-semibold text-sm">
                  <Lock className="w-4 h-4" />
                  <span>Cryptographic CSRF &amp; Sessions</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Double-submit HMAC-SHA256 tokens with timing-safe validation. Session IDs are cryptographically random 256-bit tokens with HttpOnly, SameSite=Lax flags.
                </p>
                <div className="text-[11px] text-slate-500 font-mono bg-slate-950 p-2 rounded border border-slate-800">
                  Algorithm: HMAC-SHA256 + Argon2id
                </div>
              </div>

              <div className="rounded-lg bg-slate-900/40 border border-slate-800/80 p-4 space-y-2">
                <div className="flex items-center gap-2 text-purple-400 font-semibold text-sm">
                  <Radio className="w-4 h-4" />
                  <span>Scope Verification Protocol</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  The testing engine requires target endpoints to be in AUTHORIZED status before launching test runs. Tests against revoked or pending targets are rejected at the service layer.
                </p>
                <div className="text-[11px] text-slate-500 font-mono bg-slate-950 p-2 rounded border border-slate-800">
                  Ethical Rule: Explicit Scope Authorization
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PROJECTS & TARGETS */}
        {activeTab === 'projects' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Left Column: Create Project & Project List */}
              <div className="space-y-4">
                <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-4">
                  <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                    <Plus className="w-4 h-4 text-cyan-400" />
                    <span>Create Research Project</span>
                  </h3>
                  <form onSubmit={handleCreateProject} className="space-y-3">
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Project Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Q3 Banking Portal Audit"
                        value={newProjectName}
                        onChange={(e) => setNewProjectName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 block mb-1">Description (Optional)</label>
                      <textarea
                        placeholder="Objective, scope boundaries, compliance standards..."
                        value={newProjectDesc}
                        onChange={(e) => setNewProjectDesc(e.target.value)}
                        rows={2}
                        className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loadingAction === 'create-project'}
                      className="w-full py-1.5 px-3 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium transition-colors"
                    >
                      {loadingAction === 'create-project' ? 'Creating...' : 'Create Project'}
                    </button>
                  </form>
                </div>

                <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-4">
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Existing Projects ({projects.length})
                  </h3>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {projects.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setSelectedProjectId(p.id)}
                        className={`w-full text-left p-2.5 rounded text-xs transition-colors border ${
                          selectedProjectId === p.id
                            ? 'bg-cyan-950/40 border-cyan-700/60 text-cyan-200'
                            : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-900'
                        }`}
                      >
                        <div className="font-medium text-white">{p.name}</div>
                        {p.description && (
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">{p.description}</div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Scoped Targets */}
              <div className="md:col-span-2 space-y-4">
                <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
                    <div>
                      <h3 className="text-sm font-semibold text-white">Authorized Target Scopes</h3>
                      <p className="text-xs text-slate-400">
                        Targets must be granted AUTHORIZED status before non-destructive probes can execute.
                      </p>
                    </div>
                  </div>

                  {/* Add Target Form */}
                  <form onSubmit={handleAddTarget} className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4 bg-slate-950 p-3 rounded border border-slate-800/80">
                    <input
                      type="text"
                      placeholder="Target Name (e.g. Lab Web Node)"
                      value={newTargetName}
                      onChange={(e) => setNewTargetName(e.target.value)}
                      className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                      required
                    />
                    <input
                      type="url"
                      placeholder="https://example.com or http://localhost:3000/api/lab/target-app"
                      value={newTargetUrl}
                      onChange={(e) => setNewTargetUrl(e.target.value)}
                      className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                      required
                    />
                    <button
                      type="submit"
                      disabled={loadingAction === 'add-target'}
                      className="py-1.5 px-3 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
                    >
                      {loadingAction === 'add-target' ? 'Adding...' : '+ Add Target to Scope'}
                    </button>
                  </form>

                  {/* Targets Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 font-mono">
                          <th className="py-2 px-3">Target Name</th>
                          <th className="py-2 px-3">URL</th>
                          <th className="py-2 px-3">Authorization</th>
                          <th className="py-2 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {targets.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-6 text-center text-slate-500">
                              No targets added yet for this project. Add one above or click "Launch Lab Demonstration" in Overview!
                            </td>
                          </tr>
                        ) : (
                          targets.map((t) => (
                            <tr key={t.id} className="hover:bg-slate-900/40">
                              <td className="py-2.5 px-3 font-medium text-slate-200">{t.name}</td>
                              <td className="py-2.5 px-3 font-mono text-[11px] text-cyan-300 truncate max-w-xs">
                                {t.url}
                              </td>
                              <td className="py-2.5 px-3">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                    t.authorizationStatus === 'AUTHORIZED'
                                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                      : 'bg-amber-950 text-amber-300 border border-amber-800'
                                  }`}
                                >
                                  {t.authorizationStatus === 'AUTHORIZED' ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Lock className="w-3 h-3 text-amber-400" />
                                  )}
                                  {t.authorizationStatus}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right space-x-2">
                                <button
                                  onClick={() => handleToggleTargetAuth(t)}
                                  disabled={loadingAction === `auth-${t.id}`}
                                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                                    t.authorizationStatus === 'AUTHORIZED'
                                      ? 'bg-slate-800 text-amber-300 hover:bg-slate-700'
                                      : 'bg-emerald-900/60 text-emerald-300 hover:bg-emerald-800'
                                  }`}
                                >
                                  {t.authorizationStatus === 'AUTHORIZED' ? 'Revoke Scope' : 'Authorize Scope'}
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: WSTG SECURITY TESTS */}
        {activeTab === 'tests' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">
                  OWASP Web Security Testing Guide Catalog
                </h3>
                <p className="text-xs text-slate-400">
                  Standardized security checks built according to OWASP WSTG v4.2 specifications.
                </p>
              </div>

              {/* Runner Bar */}
              {targets.length > 0 && (
                <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-lg border border-slate-800 text-xs">
                  <span className="text-slate-400 pl-2">Target:</span>
                  <select
                    value={selectedTargetId}
                    onChange={(e) => setSelectedTargetId(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-slate-200 text-xs"
                  >
                    {targets.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.authorizationStatus})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Test Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tests.map((test) => (
                <div
                  key={test.id}
                  className="rounded-lg bg-slate-900/50 border border-slate-800 p-4 flex flex-col justify-between hover:border-slate-700 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded font-mono text-[11px] font-semibold bg-cyan-950/80 text-cyan-400 border border-cyan-800/60">
                        {test.wstgId}
                      </span>
                      <span
                        className={`text-[10px] uppercase font-semibold px-2 py-0.5 rounded ${
                          test.defaultSeverity === 'HIGH'
                            ? 'bg-rose-950 text-rose-300 border border-rose-800'
                            : test.defaultSeverity === 'MEDIUM'
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : 'bg-blue-950 text-blue-300 border border-blue-800'
                        }`}
                      >
                        {test.defaultSeverity}
                      </span>
                    </div>

                    <h4 className="text-sm font-semibold text-white leading-snug">{test.name}</h4>
                    <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                      {test.description}
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-800/80 flex items-center justify-between">
                    <span className="text-[11px] font-mono text-slate-500">
                      {test.executionPolicy}
                    </span>
                    <button
                      onClick={() => handleRunTest(test.id, selectedTargetId)}
                      disabled={!selectedTargetId || loadingAction === `run-${test.id}`}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium transition-all disabled:opacity-40"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>{loadingAction === `run-${test.id}` ? 'Testing...' : 'Execute'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: VULNERABILITY FINDINGS */}
        {activeTab === 'findings' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">
                  Identified Findings &amp; Triage Board
                </h3>
                <p className="text-xs text-slate-400">
                  Triaged vulnerability issues with verifiable HTTP reproduction evidence and remediation guides.
                </p>
              </div>

              {/* Severity Filter */}
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs text-slate-400">Filter:</span>
                <select
                  value={filterSeverity}
                  onChange={(e) => setFilterSeverity(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-200"
                >
                  <option value="ALL">All Severities ({findings.length})</option>
                  <option value="HIGH">High ({highCount})</option>
                  <option value="MEDIUM">Medium ({medCount})</option>
                  <option value="LOW">Low ({lowCount})</option>
                  <option value="INFO">Info ({infoCount})</option>
                </select>
              </div>
            </div>

            {/* Findings List & Detail Split Screen */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Findings Left Table */}
              <div className="lg:col-span-2 space-y-3">
                {filteredFindings.length === 0 ? (
                  <div className="rounded-lg bg-slate-900/40 border border-slate-800 p-8 text-center space-y-3">
                    <Bug className="w-8 h-8 text-slate-600 mx-auto" />
                    <p className="text-sm text-slate-400">No findings detected for this project yet.</p>
                    <button
                      onClick={handleRunLabDemo}
                      className="px-4 py-2 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium"
                    >
                      Launch Lab Demonstration Run
                    </button>
                  </div>
                ) : (
                  filteredFindings.map((finding) => (
                    <div
                      key={finding.id}
                      onClick={() => setActiveFinding(finding)}
                      className={`p-4 rounded-lg border transition-all cursor-pointer ${
                        activeFinding?.id === finding.id
                          ? 'bg-slate-900 border-cyan-500 shadow-md shadow-cyan-950/40'
                          : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                                finding.severity === 'HIGH'
                                  ? 'bg-rose-950 text-rose-300 border border-rose-800'
                                  : finding.severity === 'MEDIUM'
                                  ? 'bg-amber-950 text-amber-300 border border-amber-800'
                                  : 'bg-blue-950 text-blue-300 border border-blue-800'
                              }`}
                            >
                              {finding.severity}
                            </span>
                            <span className="text-[11px] font-mono text-cyan-400 bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-900/60">
                              {finding.wstgId}
                            </span>
                            <span className="text-xs text-slate-400">
                              Status:{' '}
                              <span className="text-slate-200 font-semibold">{finding.status}</span>
                            </span>
                          </div>
                          <h4 className="text-sm font-semibold text-white leading-tight">
                            {finding.title}
                          </h4>
                          <p className="text-xs text-slate-400 font-mono truncate max-w-lg">
                            {finding.affectedUrl}
                          </p>
                        </div>

                        {/* Status Quick Changer */}
                        <div onClick={(e) => e.stopPropagation()}>
                          <select
                            value={finding.status}
                            onChange={(e) => handleUpdateFindingStatus(finding.id, e.target.value)}
                            className="bg-slate-950 border border-slate-800 text-[11px] text-slate-300 rounded px-2 py-1"
                          >
                            <option value="OPEN">OPEN</option>
                            <option value="CONFIRMED">CONFIRMED</option>
                            <option value="IN_PROGRESS">IN_PROGRESS</option>
                            <option value="RESOLVED">RESOLVED</option>
                            <option value="FALSE_POSITIVE">FALSE_POSITIVE</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Finding Right Detail Panel */}
              <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-5 space-y-4">
                {activeFinding ? (
                  <>
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800">
                          {activeFinding.wstgId}
                        </span>
                        <span className="text-xs font-semibold text-rose-400">{activeFinding.severity} SEVERITY</span>
                      </div>
                      <h3 className="text-base font-bold text-white leading-snug">{activeFinding.title}</h3>
                      <p className="text-xs text-slate-400 font-mono mt-1 break-all bg-slate-950 p-2 rounded border border-slate-800">
                        {activeFinding.affectedUrl}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <h5 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Description</h5>
                      <p className="text-xs text-slate-400 leading-relaxed">{activeFinding.description}</p>
                    </div>

                    {activeFinding.remediation && (
                      <div className="space-y-1 bg-emerald-950/20 border border-emerald-800/40 p-3 rounded">
                        <h5 className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Remediation Recommendation</span>
                        </h5>
                        <p className="text-xs text-slate-300 leading-relaxed">{activeFinding.remediation}</p>
                      </div>
                    )}

                    {activeFinding.evidence && (
                      <div className="space-y-2">
                        <h5 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                          HTTP Evidence Artifact
                        </h5>
                        <div className="bg-slate-950 p-3 rounded border border-slate-800 font-mono text-[11px] text-slate-300 max-h-56 overflow-y-auto space-y-2">
                          {activeFinding.evidence.details && (
                            <div className="text-amber-300">{activeFinding.evidence.details}</div>
                          )}
                          {activeFinding.evidence.request && (
                            <div>
                              <span className="text-cyan-400">Request: </span>
                              {activeFinding.evidence.request.method} {activeFinding.evidence.request.url}
                            </div>
                          )}
                          {activeFinding.evidence.response?.statusCode && (
                            <div>
                              <span className="text-purple-400">Response Code: </span>
                              {activeFinding.evidence.response.statusCode}
                            </div>
                          )}
                          {activeFinding.evidence.indicators?.length > 0 && (
                            <div>
                              <span className="text-rose-400">Indicators: </span>
                              <ul className="list-disc list-inside pl-1 text-[10px] text-slate-400">
                                {activeFinding.evidence.indicators.map((ind: string, idx: number) => (
                                  <li key={idx}>{ind}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="py-16 text-center text-slate-500 space-y-2">
                    <Search className="w-6 h-6 mx-auto opacity-50" />
                    <p className="text-xs">Click on any finding to inspect technical details and HTTP evidence.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: AUDIT REPORTS */}
        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">Security Audit Reports</h3>
                <p className="text-xs text-slate-400">
                  Generate executive summaries and technical vulnerability reports in standard Markdown / JSON format.
                </p>
              </div>

              <button
                onClick={handleGenerateReport}
                disabled={!selectedProjectId || loadingAction === 'gen-report'}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium transition-colors disabled:opacity-50"
              >
                <FileText className="w-4 h-4" />
                <span>{loadingAction === 'gen-report' ? 'Compiling Report...' : 'Compile Security Report'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Reports List */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Generated Reports ({reports.length})
                </h4>
                {reports.length === 0 ? (
                  <div className="p-6 rounded-lg bg-slate-900/40 border border-slate-800 text-center text-xs text-slate-500">
                    No reports generated for this project yet. Click 'Compile Security Report' to create one!
                  </div>
                ) : (
                  reports.map((rep) => (
                    <div
                      key={rep.id}
                      onClick={() => setActiveReport(rep)}
                      className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                        activeReport?.id === rep.id
                          ? 'bg-slate-900 border-cyan-500 text-white'
                          : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:bg-slate-900'
                      }`}
                    >
                      <div className="text-xs font-semibold">{rep.title}</div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1 font-mono">
                        <span>{rep.format}</span>
                        <span>{new Date(rep.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Report Preview */}
              <div className="lg:col-span-2 rounded-lg bg-slate-900/60 border border-slate-800 p-5 space-y-4">
                {activeReport ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                      <div>
                        <h4 className="text-sm font-bold text-white">{activeReport.title}</h4>
                        <span className="text-xs text-slate-400 font-mono">Format: {activeReport.format}</span>
                      </div>
                      <button
                        onClick={() => copyToClipboard(activeReport.content)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                      >
                        {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedText ? 'Copied' : 'Copy Report'}</span>
                      </button>
                    </div>

                    <pre className="bg-slate-950 p-4 rounded border border-slate-800 font-mono text-xs text-slate-300 whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
                      {activeReport.content}
                    </pre>
                  </div>
                ) : (
                  <div className="py-20 text-center text-slate-500 space-y-2">
                    <FileCode2 className="w-8 h-8 mx-auto opacity-40" />
                    <p className="text-xs">Select or compile a report to inspect technical output.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: AUDIT TRAIL */}
        {activeTab === 'audit' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Security Audit Trail</h3>
              <p className="text-xs text-slate-400">
                Tamper-evident system activity log capturing authentication, test runs, scope adjustments, and finding status modifications.
              </p>
            </div>

            {currentUser?.role === 'USER' ? (
              <div className="p-6 rounded-lg bg-amber-950/30 border border-amber-800 text-amber-300 text-xs space-y-2">
                <div className="font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Access Restricted by Role-Based Access Control (RBAC)</span>
                </div>
                <p>
                  Audit log access requires either <strong>ADMIN</strong> or <strong>RESEARCHER</strong> role. You are currently authenticated with the <strong>USER (Analyst)</strong> role.
                </p>
                <p>
                  Use the quick switcher in the top bar to switch to <strong>Admin</strong> or <strong>Researcher</strong> to view the security audit trail.
                </p>
              </div>
            ) : (
              <div className="rounded-lg bg-slate-900/60 border border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-mono bg-slate-950">
                        <th className="py-2.5 px-3">Timestamp</th>
                        <th className="py-2.5 px-3">Action</th>
                        <th className="py-2.5 px-3">Actor &amp; Role</th>
                        <th className="py-2.5 px-3">IP Address</th>
                        <th className="py-2.5 px-3 text-right">Outcome</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {auditLogs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-slate-500">
                            No audit logs recorded yet.
                          </td>
                        </tr>
                      ) : (
                        auditLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-900/40">
                            <td className="py-2 px-3 font-mono text-slate-400">
                              {new Date(log.createdAt).toLocaleTimeString()}
                            </td>
                            <td className="py-2 px-3 font-medium text-slate-200 font-mono text-[11px]">
                              {log.action}
                            </td>
                            <td className="py-2 px-3 text-slate-300">
                              <span>{log.performedByEmail}</span>{' '}
                              <span className="text-[10px] text-slate-500 font-mono">({log.performedByRole})</span>
                            </td>
                            <td className="py-2 px-3 font-mono text-slate-400 text-[11px]">
                              {log.ipAddress || '127.0.0.1'}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  log.outcome === 'SUCCESS'
                                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                    : 'bg-rose-950 text-rose-300 border border-rose-800'
                                }`}
                              >
                                {log.outcome}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 7: ETHICAL LAB NODE */}
        {activeTab === 'lab' && (
          <div className="space-y-6">
            <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">Ethical Lab Simulation Target Endpoint</h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                The application embeds a self-contained, safe simulation node at{' '}
                <code className="bg-slate-950 px-2 py-0.5 rounded text-cyan-300 font-mono">
                  /api/lab/target-app
                </code>
                . It replicates realistic security configurations and vulnerabilities for hands-on learning without risking third-party services.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="bg-slate-950 p-4 rounded border border-slate-800 space-y-2">
                  <h4 className="text-xs font-semibold text-cyan-400 font-mono">Simulated Security Checks</h4>
                  <ul className="text-xs text-slate-400 space-y-1.5 list-disc list-inside">
                    <li>
                      <strong className="text-slate-300">WSTG-CONF-07:</strong> Lacks HSTS, Content-Security-Policy, and X-Content-Type-Options.
                    </li>
                    <li>
                      <strong className="text-slate-300">WSTG-INFO-02:</strong> Leaks software versions via Server: Apache/2.4.41 and X-Powered-By: Express/4.18.2.
                    </li>
                    <li>
                      <strong className="text-slate-300">WSTG-CONF-05:</strong> Exposes configuration artifacts at /.env and /.git/HEAD.
                    </li>
                    <li>
                      <strong className="text-slate-300">WSTG-SESS-02:</strong> Sets session cookies without the HttpOnly attribute.
                    </li>
                    <li>
                      <strong className="text-slate-300">WSTG-APIT-01:</strong> Responds to HTTP TRACE with reflected debug headers.
                    </li>
                  </ul>
                </div>

                <div className="bg-slate-950 p-4 rounded border border-slate-800 space-y-2 font-mono text-xs">
                  <h4 className="text-xs font-semibold text-blue-400">Direct Probe Tester</h4>
                  <p className="text-[11px] text-slate-400 font-sans">
                    You can inspect the live target response headers directly using curl:
                  </p>
                  <pre className="bg-slate-900 p-2.5 rounded text-[11px] text-slate-300 overflow-x-auto">
                    curl -i http://localhost:3000/api/lab/target-app
                  </pre>
                  <p className="text-[11px] text-slate-400 font-sans mt-2">
                    Probing for exposed config:
                  </p>
                  <pre className="bg-slate-900 p-2.5 rounded text-[11px] text-slate-300 overflow-x-auto">
                    curl -i http://localhost:3000/api/lab/target-app/.env
                  </pre>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 text-slate-500 text-[11px] py-4 px-4 lg:px-8 text-center mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Web Application Security Research &amp; Testing Lab &bull; OWASP WSTG v4.2 Compliance Engine</span>
          <span className="font-mono text-slate-600">Local Lab Environment &bull; Strictly Non-Destructive Active Verification</span>
        </div>
      </footer>
    </div>
  );
}
