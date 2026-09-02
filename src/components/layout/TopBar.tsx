import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Sun,
  Moon,
  LogOut,
  FolderPlus,
  Activity,
  User,
  Check,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useProjects } from '../../context/ProjectContext';
import { useTheme } from '../../context/ThemeContext';
import { Button } from '../ui/Button';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const { currentUser, systemHealth, logout } = useAuth();
  const { projects, selectedProjectId, setSelectedProjectId } = useProjects();
  const { theme, setTheme, actualTheme } = useTheme();
  const navigate = useNavigate();

  const [projectMenuOpen, setProjectMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const dbConnected = systemHealth?.database?.connected;
  const isEphemeral = systemHealth?.database?.mode === 'in_memory_ephemeral';

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 z-20">
      {/* Left: Mobile Toggle & Project Selector */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 rounded text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Project Selector */}
        <div className="relative">
          <button
            onClick={() => setProjectMenuOpen(!projectMenuOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors"
          >
            <span className="text-slate-400 font-normal">Project:</span>
            <span className="max-w-[140px] sm:max-w-[200px] truncate font-semibold">
              {projects.find((p) => p.id === selectedProjectId)?.name || 'Select Project'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {projectMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setProjectMenuOpen(false)}
              />
              <div className="absolute left-0 mt-1.5 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-lg z-40 py-1 max-h-80 overflow-y-auto">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                  Switch Scope
                </div>
                {projects.length === 0 ? (
                  <div className="px-3 py-3 text-xs text-slate-500 italic">No projects found.</div>
                ) : (
                  projects.map((proj) => (
                    <button
                      key={proj.id}
                      onClick={() => {
                        setSelectedProjectId(proj.id);
                        setProjectMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors"
                    >
                      <span className="truncate text-slate-800 dark:text-slate-200 font-medium">
                        {proj.name}
                      </span>
                      {selectedProjectId === proj.id && (
                        <Check className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      )}
                    </button>
                  ))
                )}
                <div className="border-t border-slate-100 dark:border-slate-800 mt-1 pt-1 px-2">
                  <button
                    onClick={() => {
                      setProjectMenuOpen(false);
                      navigate('/projects');
                    }}
                    className="w-full text-left px-2 py-1.5 text-xs text-blue-600 dark:text-blue-400 font-medium hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded flex items-center gap-1.5"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    Manage / New Project
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Right: Engine Status, Theme Toggle, User Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* System Health / DB Status Badge */}
        <div
          title={`Backend: ${systemHealth?.status || 'Unknown'} | Database: ${
            dbConnected ? 'PostgreSQL' : isEphemeral ? 'In-Memory Store (Dev/Test)' : 'Disconnected'
          }`}
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-slate-600 dark:text-slate-300"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              dbConnected
                ? 'bg-emerald-500'
                : isEphemeral
                ? 'bg-amber-500'
                : 'bg-rose-500'
            }`}
          />
          <span className="text-[11px]">
            {dbConnected ? 'PG: CONNECTED' : isEphemeral ? 'MEM: STORE' : 'DB: OFFLINE'}
          </span>
        </div>

        {/* Theme Switcher */}
        <button
          onClick={() => setTheme(actualTheme === 'dark' ? 'light' : 'dark')}
          className="p-1.5 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          aria-label="Toggle color theme"
          title={`Currently ${actualTheme} mode`}
        >
          {actualTheme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-slate-600" />
          )}
        </button>

        {/* Profile Settings */}
        <button
          onClick={() => navigate('/profile')}
          className="hidden sm:flex items-center gap-1.5 p-1.5 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium"
          title="Profile & Settings"
        >
          <User className="w-4 h-4" />
          <span className="max-w-[100px] truncate">{currentUser?.displayName || 'User'}</span>
        </button>

        {/* Logout Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          icon={<LogOut className="w-3.5 h-3.5 text-rose-500" />}
          className="text-xs"
        >
          <span className="hidden sm:inline">Sign Out</span>
        </Button>
      </div>
    </header>
  );
}
