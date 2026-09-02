import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Shield,
  LayoutDashboard,
  FolderGit2,
  Crosshair,
  FileCode2,
  Zap,
  PlayCircle,
  Bug,
  FileText,
  Files,
  ClipboardList,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useProjects } from '../../context/ProjectContext';
import { RoleBadge } from '../ui/Badge';

interface SidebarProps {
  onCloseMobile?: () => void;
}

export function Sidebar({ onCloseMobile }: SidebarProps) {
  const { currentUser } = useAuth();
  const { activeProject } = useProjects();

  const navItems = [
    { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Projects', to: '/projects', icon: FolderGit2 },
    { label: 'Targets', to: '/targets', icon: Crosshair },
    { label: 'WSTG Test Catalog', to: '/security-tests', icon: FileCode2 },
    { label: 'Test Runner', to: '/test-runner', icon: Zap },
    { label: 'Test Runs', to: '/test-runs', icon: PlayCircle },
    { label: 'Findings', to: '/findings', icon: Bug },
    { label: 'Security Reports', to: '/reports', icon: FileText },
    { label: 'Evidence Files', to: '/files', icon: Files },
  ];

  // RBAC for audit log view (accessible to ADMIN and RESEARCHER)
  const canViewAudit = currentUser?.role === 'ADMIN' || currentUser?.role === 'RESEARCHER';

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 text-slate-300 flex flex-col h-full select-none">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center text-white shadow-xs">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <span className="font-semibold text-sm tracking-tight text-white block">
              AppSec Lab
            </span>
            <span className="text-[10px] text-slate-400 font-mono block uppercase tracking-wider">
              Research &amp; Testing
            </span>
          </div>
        </div>
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="md:hidden text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Active Project Scope Indicator */}
      <div className="px-4 py-3 bg-slate-950/60 border-b border-slate-850">
        <div className="text-[10px] uppercase font-semibold tracking-wider text-slate-400 mb-1 flex items-center justify-between">
          <span>Active Scope</span>
          {activeProject ? (
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          ) : (
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          )}
        </div>
        <div className="font-medium text-xs text-white truncate" title={activeProject?.name || 'No project selected'}>
          {activeProject ? activeProject.name : 'Select or create a project'}
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Core Operations
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded transition-colors ${
                  isActive
                    ? 'bg-blue-600/15 text-blue-400 font-semibold border-l-2 border-blue-500 rounded-l-none'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}

        {canViewAudit && (
          <>
            <div className="pt-4 px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Governance
            </div>
            <NavLink
              to="/audit-logs"
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded transition-colors ${
                  isActive
                    ? 'bg-blue-600/15 text-blue-400 font-semibold border-l-2 border-blue-500 rounded-l-none'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`
              }
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span>Audit Trail</span>
            </NavLink>
          </>
        )}
      </nav>

      {/* Current User Role Footer */}
      {currentUser && (
        <div className="p-3 border-t border-slate-800 bg-slate-950/40">
          <NavLink
            to="/profile"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 p-2 rounded hover:bg-slate-800 transition-colors"
          >
            <div className="w-7 h-7 rounded bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-white truncate">
                {currentUser.displayName}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <RoleBadge role={currentUser.role} />
              </div>
            </div>
          </NavLink>
        </div>
      )}
    </aside>
  );
}
