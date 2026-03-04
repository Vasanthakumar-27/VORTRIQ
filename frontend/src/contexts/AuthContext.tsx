'use client';

/**
 * Authentication Context - Global auth state management
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { User } from '@/types';
import { authApi } from '@/lib/api';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, username: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Check auth status on mount
  const checkAuth = useCallback(async () => {
    if (!authApi.isAuthenticated()) {
      setIsLoading(false);
      return;
    }

    try {
      const userData = await authApi.getMe();
      setUser(userData);
    } catch (error) {
      console.error('Auth check failed:', error);
      authApi.logout();
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Login handler
  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      await authApi.login({ email, password });
      const userData = await authApi.getMe();
      setUser(userData);
      router.push('/dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  // Register handler
  const register = async (email: string, username: string, password: string) => {
    setIsLoading(true);
    try {
      await authApi.register({ email, username, password });
      // Auto-login after registration
      await login(email, password);
    } finally {
      setIsLoading(false);
    }
  };

  // Logout handler
  const logout = () => {
    authApi.logout();
    setUser(null);
    router.push('/login');
  };

  // Refresh user data
  const refreshUser = async () => {
    if (!authApi.isAuthenticated()) return;
    try {
      const userData = await authApi.getMe();
      setUser(userData);
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
