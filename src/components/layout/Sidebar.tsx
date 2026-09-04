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
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useProjects } from '../../context/ProjectContext';
import { RoleBadge } from '../ui/Badge';

interface SidebarProps {
  onCloseMobile?: () => void;
}

interface NavSection {
  title: string;
  items: {
    label: string;
    to: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

export function Sidebar({ onCloseMobile }: SidebarProps) {
  const { currentUser } = useAuth();
  const { activeProject } = useProjects();

  const navSections: NavSection[] = [
    {
      title: 'Overview',
      items: [
        { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
      ],
    },
    {
      title: 'Scope & Assets',
      items: [
        { label: 'Projects', to: '/projects', icon: FolderGit2 },
        { label: 'Targets', to: '/targets', icon: Crosshair },
      ],
    },
    {
      title: 'Security Testing',
      items: [
        { label: 'WSTG Catalog', to: '/security-tests', icon: FileCode2 },
        { label: 'Test Runner', to: '/test-runner', icon: Zap },
        { label: 'Execution Runs', to: '/test-runs', icon: PlayCircle },
      ],
    },
    {
      title: 'Vulnerabilities & Proofs',
      items: [
        { label: 'Findings', to: '/findings', icon: Bug },
        { label: 'Evidence Files', to: '/files', icon: Files },
        { label: 'Security Reports', to: '/reports', icon: FileText },
      ],
    },
  ];

  const canViewAudit = currentUser?.role === 'ADMIN' || currentUser?.role === 'RESEARCHER';

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 text-slate-300 flex flex-col h-full select-none shrink-0">
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded bg-blue-600 flex items-center justify-center text-white shadow-xs">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <span className="font-semibold text-xs tracking-tight text-white block">
              WEBSEC LAB
            </span>
            <span className="text-[10px] text-slate-400 font-mono block tracking-wide">
              Security Console
            </span>
          </div>
        </div>
        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="md:hidden text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-3 border-b border-slate-800/80 bg-slate-950/40">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">
            Active Scope
          </span>
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              activeProject ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
        </div>
        <div
          className="font-medium text-xs text-white truncate"
          title={activeProject?.name || 'No project selected'}
        >
          {activeProject ? activeProject.name : 'No active project'}
        </div>
        <div className="text-[10px] text-slate-400 truncate mt-0.5 font-mono">
          {activeProject ? `ID: ${activeProject.id.slice(-8)}` : 'Select or create project'}
        </div>
      </div>

      <nav className="flex-1 px-2.5 py-3 space-y-4 overflow-y-auto">
        {navSections.map((section) => (
          <div key={section.title} className="space-y-0.5">
            <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {section.title}
            </div>
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors ${
                      isActive
                        ? 'bg-slate-800 text-white font-semibold border-l-2 border-blue-500 rounded-l-none'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        ))}

        {canViewAudit && (
          <div className="space-y-0.5 pt-1">
            <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Governance
            </div>
            <NavLink
              to="/audit-logs"
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-2.5 py-1.5 text-xs font-medium rounded transition-colors ${
                  isActive
                    ? 'bg-slate-800 text-white font-semibold border-l-2 border-blue-500 rounded-l-none'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`
              }
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span>Audit Trail</span>
            </NavLink>
          </div>
        )}
      </nav>

      {currentUser && (
        <div className="p-2.5 border-t border-slate-800 bg-slate-950/40">
          <NavLink
            to="/profile"
            onClick={onCloseMobile}
            className="flex items-center justify-between p-1.5 rounded hover:bg-slate-800/80 transition-colors group"
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0">
                <UserCheck className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-white truncate">
                  {currentUser.displayName}
                </div>
                <div className="text-[10px] text-slate-400 font-mono truncate">
                  {currentUser.role}
                </div>
              </div>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-300 shrink-0" />
          </NavLink>
        </div>
      )}

      <div className="px-3.5 py-2 border-t border-slate-800/90 bg-slate-950/80 flex items-center justify-between text-xs">
        <span className="text-[10px] font-mono text-slate-400 tracking-wider uppercase">Developer</span>
        <span className="font-medium text-slate-200 text-xs flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
          Nasrat Khan
        </span>
      </div>
    </aside>
  );
}
