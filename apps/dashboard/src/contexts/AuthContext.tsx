import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { User, Organization, Membership, Role } from '@/types';
import { authApi } from '@/api/auth';
import { toast } from 'sonner';

interface AuthState {
  user: User | null;
  organization: Organization | null;
  membership: Membership | null;
  role: Role | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setAuth: (data: { user: User; organization?: Organization; membership?: Membership; accessToken: string }) => void;
  hasRole: (minRole: Role) => boolean;
}

const ROLE_HIERARCHY: Record<Role, number> = { OWNER: 3, ADMIN: 2, MEMBER: 1 };

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    organization: null,
    membership: null,
    role: null,
    accessToken: localStorage.getItem('accessToken'),
    isAuthenticated: false,
    isLoading: true,
  });

  const setAuth = useCallback(
    (data: {
      user: User;
      organization?: Organization;
      membership?: Membership;
      accessToken: string;
    }) => {
      localStorage.setItem('accessToken', data.accessToken);
      setState({
        user: data.user,
        organization: data.organization ?? null,
        membership: data.membership ?? null,
        role: (data.membership?.role ?? null) as Role | null,
        accessToken: data.accessToken,
        isAuthenticated: true,
        isLoading: false,
      });
    },
    [],
  );

  // On mount, validate existing token via /auth/me
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      setState((s) => ({ ...s, isLoading: false }));
      return;
    }
    authApi
      .me()
      .then((user) => {
        setState((s) => ({ ...s, user, isAuthenticated: true, isLoading: false }));
      })
      .catch(() => {
        localStorage.removeItem('accessToken');
        setState((s) => ({ ...s, isLoading: false }));
      });
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await authApi.login({ email, password });
      setAuth({
        user: result.user,
        organization: result.organization,
        membership: result.membership,
        accessToken: result.accessToken,
      });
    },
    [setAuth],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      /* ignore – best-effort server-side invalidation */
    }
    localStorage.removeItem('accessToken');
    setState({
      user: null,
      organization: null,
      membership: null,
      role: null,
      accessToken: null,
      isAuthenticated: false,
      isLoading: false,
    });
    toast.success('Logged out successfully');
  }, []);

  const hasRole = useCallback(
    (minRole: Role): boolean => {
      if (!state.role) return false;
      return ROLE_HIERARCHY[state.role] >= ROLE_HIERARCHY[minRole];
    },
    [state.role],
  );

  return (
    <AuthContext.Provider value={{ ...state, login, logout, setAuth, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
