import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Sun,
  Moon,
  LogOut,
  FolderPlus,
  User,
  Check,
  ChevronDown,
  Search,
  Shield,
  Layers,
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
  const { setTheme, actualTheme } = useTheme();
  const navigate = useNavigate();

  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [projectSearch, setProjectSearch] = useState('');

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId),
    [projects, selectedProjectId]
  );

  const filteredProjects = useMemo(() => {
    if (!projectSearch.trim()) return projects;
    const q = projectSearch.toLowerCase().trim();
    return projects.filter(
      (p) => p.name.toLowerCase().includes(q) || (p.description && p.description.toLowerCase().includes(q))
    );
  }, [projects, projectSearch]);

  const dbConnected = systemHealth?.database?.connected;
  const isEphemeral = systemHealth?.database?.mode === 'in_memory_ephemeral';

  return (
    <header className="h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-5 flex items-center justify-between gap-3 z-20 shrink-0">
      {/* Left: Mobile Toggle & Project Context Control */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={onOpenMobileMenu}
          className="md:hidden p-1.5 rounded text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Open menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Polished Project Context Control */}
        <div className="relative">
          <button
            onClick={() => {
              setProjectMenuOpen(!projectMenuOpen);
              setProjectSearch('');
            }}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors"
          >
            <Layers className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <span className="text-slate-400 font-normal hidden sm:inline">Scope:</span>
            <span className="max-w-[130px] sm:max-w-[180px] md:max-w-[220px] truncate font-semibold">
              {activeProject?.name || 'Select Project'}
            </span>
            {activeProject && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            )}
            <ChevronDown className="w-3 h-3 text-slate-400 ml-0.5 shrink-0" />
          </button>

          {projectMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setProjectMenuOpen(false)}
              />
              <div className="absolute left-0 mt-1.5 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl z-40 py-1.5 overflow-hidden">
                <div className="px-3 py-1 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 mb-1.5">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    Project Scope
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {projects.length} Total
                  </span>
                </div>

                {/* Search Input for > 3 projects */}
                {projects.length > 3 && (
                  <div className="px-2 pb-1.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
                      <input
                        type="text"
                        value={projectSearch}
                        onChange={(e) => setProjectSearch(e.target.value)}
                        placeholder="Search projects..."
                        className="w-full pl-8 pr-2.5 py-1 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        autoFocus
                      />
                    </div>
                  </div>
                )}

                <div className="max-h-60 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-800/40">
                  {filteredProjects.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-slate-400 italic">
                      {projects.length === 0
                        ? 'No projects created yet.'
                        : 'No matching projects found.'}
                    </div>
                  ) : (
                    filteredProjects.map((proj) => {
                      const isSelected = selectedProjectId === proj.id;
                      return (
                        <button
                          key={proj.id}
                          onClick={() => {
                            setSelectedProjectId(proj.id);
                            setProjectMenuOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors ${
                            isSelected ? 'bg-blue-50/50 dark:bg-blue-950/30' : ''
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`truncate font-medium ${
                                  isSelected
                                    ? 'text-blue-600 dark:text-blue-400 font-semibold'
                                    : 'text-slate-800 dark:text-slate-200'
                                }`}
                              >
                                {proj.name}
                              </span>
                              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                                {proj.status}
                              </span>
                            </div>
                            {proj.description && (
                              <div className="text-[10px] text-slate-400 truncate mt-0.5">
                                {proj.description}
                              </div>
                            )}
                          </div>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="border-t border-slate-100 dark:border-slate-800/80 mt-1 pt-1.5 px-2">
                  <button
                    onClick={() => {
                      setProjectMenuOpen(false);
                      navigate('/projects');
                    }}
                    className="w-full text-left px-2 py-1.5 text-xs text-blue-600 dark:text-blue-400 font-medium hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded flex items-center gap-1.5 transition-colors"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>Manage / Create Project</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Right: Engine Status, Theme Toggle, User Dropdown */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* System Health / DB Status Badge */}
        <div
          title={`Backend: ${systemHealth?.status || 'Active'} | Storage: ${
            dbConnected ? 'PostgreSQL Persistent' : isEphemeral ? 'In-Memory Ephemeral' : 'Offline'
          }`}
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              dbConnected
                ? 'bg-emerald-500'
                : isEphemeral
                ? 'bg-amber-500'
                : 'bg-rose-500'
            }`}
          />
          <span className="text-[10px] uppercase">
            {dbConnected ? 'PG: ACTIVE' : isEphemeral ? 'MEM: ACTIVE' : 'DB: OFFLINE'}
          </span>
        </div>

        {/* Theme Switcher */}
        <button
          onClick={() => setTheme(actualTheme === 'dark' ? 'light' : 'dark')}
          className="p-1.5 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          aria-label="Toggle color theme"
          title={`Currently ${actualTheme} mode - click to toggle`}
        >
          {actualTheme === 'dark' ? (
            <Sun className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-slate-600" />
          )}
        </button>

        {/* Profile Settings */}
        <button
          onClick={() => navigate('/profile')}
          className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium transition-colors"
          title="Profile & Identity Settings"
        >
          <User className="w-3.5 h-3.5 text-slate-400" />
          <span className="max-w-[100px] truncate">{currentUser?.displayName || 'User'}</span>
        </button>

        {/* Logout Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          icon={<LogOut className="w-3 h-3 text-rose-500" />}
          className="text-xs py-1 px-2.5"
        >
          <span className="hidden sm:inline">Sign Out</span>
        </Button>
      </div>
    </header>
  );
}
