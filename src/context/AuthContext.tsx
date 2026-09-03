import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, SystemHealth } from '../types/frontend';
import { api } from '../lib/api';
import { clearCachedCsrfToken, clearSessionToken } from '../lib/api/client';

interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  systemHealth: SystemHealth | null;
  checkSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, displayName: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshHealth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);

  const refreshHealth = useCallback(async () => {
    try {
      const health = await api.health();
      setSystemHealth(health);
    } catch (err) {
      console.warn('Health check unreachable:', err);
    }
  }, []);

  const checkSession = useCallback(async () => {
    try {
      setLoading(true);
      await refreshHealth();
      const meRes = await api.auth.me();
      if (meRes?.user) {
        setCurrentUser(meRes.user);
      } else {
        setCurrentUser(null);
      }
    } catch {
      // Unauthenticated or expired session
      setCurrentUser(null);
      clearSessionToken();
    } finally {
      setLoading(false);
    }
  }, [refreshHealth]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.auth.login(email, password);
    setCurrentUser(res.user);
    return res.user;
  };

  const register = async (email: string, password: string, displayName: string): Promise<User> => {
    const res = await api.auth.register(email, password, displayName);
    setCurrentUser(res.user);
    return res.user;
  };

  const logout = async (): Promise<void> => {
    try {
      await api.auth.logout();
    } finally {
      clearCachedCsrfToken();
      clearSessionToken();
      setCurrentUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        systemHealth,
        checkSession,
        login,
        register,
        logout,
        refreshHealth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
