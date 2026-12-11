import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

export type UserRole = 'admin' | 'teacher' | 'student';
export type BookLevelId = 'level1' | 'level2' | 'level3';

export interface AuthUser {
  id?: string;
  username: string;
  role: UserRole;
  displayName: string;
  allowedLevels: BookLevelId[];
}

export type AuthStatusState =
  | 'loading'
  | 'setup_required'
  | 'unauthenticated'
  | 'authenticated'
  | 'offline_error';

interface AuthActionResult {
  ok: boolean;
  error?: string;
}

interface AuthContextValue {
  status: AuthStatusState;
  user: AuthUser | null;
  token: string | null;
  refreshStatus: () => Promise<void>;
  setupAdmin: (username: string, password: string) => Promise<AuthActionResult>;
  login: (username: string, password: string) => Promise<AuthActionResult>;
  logout: () => void;
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatusState>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  // Bearer token kept strictly in JS memory (never in localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);

  const refreshStatus = useCallback(async () => {
    try {
      const headers: Record<string, string> = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch('/api/auth/status', {
        method: 'GET',
        headers,
        cache: 'no-store',
      });
      if (!res.ok) {
        setStatus('offline_error');
        return;
      }
      const data = (await res.json()) as {
        setupRequired?: boolean;
        authenticated?: boolean;
        user?: AuthUser | null;
      };
      if (data.setupRequired) {
        setToken(null);
        setUser(null);
        setStatus('setup_required');
      } else if (data.authenticated && data.user) {
        setUser({
          ...data.user,
          allowedLevels: Array.isArray(data.user.allowedLevels)
            ? data.user.allowedLevels
            : [],
        });
        setStatus('authenticated');
      } else {
        setToken(null);
        setUser(null);
        setStatus('unauthenticated');
      }
    } catch {
      setStatus((prev) => (prev === 'authenticated' ? prev : 'offline_error'));
    }
  }, [token]);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  const setupAdmin = useCallback(
    async (username: string, password: string): Promise<AuthActionResult> => {
      try {
        const res = await fetch('/api/auth/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          token?: string;
          user?: AuthUser;
          error?: string;
        };
        if (!res.ok || !data.token || !data.user) {
          if (res.status === 409) {
            await refreshStatus();
          }
          return { ok: false, error: data.error || 'Setup failed' };
        }
        setToken(data.token);
        setUser({
          ...data.user,
          allowedLevels: Array.isArray(data.user.allowedLevels)
            ? data.user.allowedLevels
            : [],
        });
        setStatus('authenticated');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error' };
      }
    },
    [refreshStatus]
  );

  const login = useCallback(
    async (username: string, password: string): Promise<AuthActionResult> => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          token?: string;
          user?: AuthUser;
          error?: string;
        };
        if (!res.ok || !data.token || !data.user) {
          if (res.status === 409) {
            await refreshStatus();
          }
          return { ok: false, error: data.error || 'Invalid credentials' };
        }
        setToken(data.token);
        setUser({
          ...data.user,
          allowedLevels: Array.isArray(data.user.allowedLevels)
            ? data.user.allowedLevels
            : [],
        });
        setStatus('authenticated');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error' };
      }
    },
    [refreshStatus]
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  const authFetch = useCallback(
    async (input: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(input, { ...init, headers });
      if (res.status === 401) {
        setToken(null);
        setUser(null);
        setStatus('unauthenticated');
      }
      return res;
    },
    [token]
  );

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        token,
        refreshStatus,
        setupAdmin,
        login,
        logout,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
