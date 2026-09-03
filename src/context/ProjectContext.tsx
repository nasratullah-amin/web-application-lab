import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Project } from '../types/frontend';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';

interface ProjectContextType {
  projects: Project[];
  selectedProjectId: string | null;
  activeProject: Project | null;
  loading: boolean;
  setSelectedProjectId: (id: string | null) => void;
  refreshProjects: () => Promise<Project[]>;
  createProject: (data: { name: string; description?: string }) => Promise<Project>;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const { currentUser, loading: authLoading } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectIdState] = useState<string | null>(() => {
    return localStorage.getItem('appsec_active_project_id');
  });
  const [loading, setLoading] = useState(false);

  const refreshProjects = useCallback(async (): Promise<Project[]> => {
    if (!currentUser) {
      setProjects([]);
      return [];
    }
    try {
      setLoading(true);
      const res = await api.projects.list(1, 100);
      const list = res?.data || [];
      setProjects(list);

      // Auto-select first project if none selected or if selected is not in list
      if (list.length > 0) {
        setSelectedProjectIdState((current) => {
          const exists = list.some((p) => p.id === current);
          const nextId = exists ? current : list[0].id;
          if (nextId) localStorage.setItem('appsec_active_project_id', nextId);
          return nextId;
        });
      } else {
        setSelectedProjectIdState(null);
        localStorage.removeItem('appsec_active_project_id');
      }
      return list;
    } catch (err: any) {
      if (err?.code === 'UNAUTHENTICATED' || err?.code === 'UNAUTHORIZED' || err?.status === 401) {
        setProjects([]);
        setSelectedProjectIdState(null);
        return [];
      }
      console.error('Failed to load projects:', err?.message || err);
      return [];
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!authLoading && currentUser) {
      refreshProjects();
    } else if (!authLoading && !currentUser) {
      setProjects([]);
      setSelectedProjectIdState(null);
    }
  }, [authLoading, currentUser, refreshProjects]);

  const setSelectedProjectId = (id: string | null) => {
    setSelectedProjectIdState(id);
    if (id) {
      localStorage.setItem('appsec_active_project_id', id);
    } else {
      localStorage.removeItem('appsec_active_project_id');
    }
  };

  const createProject = async (data: { name: string; description?: string }): Promise<Project> => {
    const res = await api.projects.create(data);
    const newProj = res.project;
    setProjects((prev) => [newProj, ...prev]);
    setSelectedProjectId(newProj.id);
    return newProj;
  };

  const activeProject = projects.find((p) => p.id === selectedProjectId) || null;

  return (
    <ProjectContext.Provider
      value={{
        projects,
        selectedProjectId,
        activeProject,
        loading,
        setSelectedProjectId,
        refreshProjects,
        createProject,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProjects(): ProjectContextType {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProjects must be used within a ProjectProvider');
  }
  return context;
}
