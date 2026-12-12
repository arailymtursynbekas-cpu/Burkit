import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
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
  retrying: boolean;
  backendUnavailable: boolean;
  isOfflineMode: boolean;
  canContinueOffline: boolean;
  offlineCachedUser: AuthUser | null;
  refreshStatus: (manual?: boolean) => Promise<void>;
  setupAdmin: (username: string, password: string) => Promise<AuthActionResult>;
  login: (username: string, password: string) => Promise<AuthActionResult>;
  logout: () => Promise<void>;
  openManualLogin: () => void;
  continueOffline: () => void;
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const OFFLINE_PROFILE_STORAGE_KEY = 'burkit_offline_user_v1';
const REQUEST_TIMEOUT_MS = 9000;
const RETRY_DELAYS_MS = [0, 600, 1400];

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizeAuthUser(raw: AuthUser): AuthUser {
  return {
    id: raw.id,
    username: raw.username,
    role: raw.role,
    displayName: raw.displayName,
    allowedLevels: Array.isArray(raw.allowedLevels) ? raw.allowedLevels : [],
  };
}

function readOfflineCachedUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(OFFLINE_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (
      typeof parsed.username === 'string' &&
      typeof parsed.displayName === 'string' &&
      (parsed.role === 'admin' || parsed.role === 'teacher' || parsed.role === 'student')
    ) {
      return {
        id: typeof parsed.id === 'string' ? parsed.id : undefined,
        username: parsed.username,
        role: parsed.role,
        displayName: parsed.displayName,
        allowedLevels: Array.isArray(parsed.allowedLevels) ? parsed.allowedLevels : [],
      };
    }
  } catch {
    // ignore
  }
  return null;
}

function saveOfflineCachedUser(user: AuthUser): void {
  try {
    // Non-secret display profile only; never store tokens or passwords in localStorage
    const snapshot: AuthUser = {
      id: user.id,
      username: user.username,
      role: user.role,
      displayName: user.displayName,
      allowedLevels: Array.isArray(user.allowedLevels) ? user.allowedLevels : [],
    };
    localStorage.setItem(OFFLINE_PROFILE_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage quota errors
  }
}

function clearOfflineCachedUser(): void {
  try {
    localStorage.removeItem(OFFLINE_PROFILE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

async function fetchWithTimeout(
  input: string,
  init: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function cleanupLegacyDevServiceWorkers(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (const reg of registrations) {
      const urls = [
        reg.active?.scriptURL,
        reg.waiting?.scriptURL,
        reg.installing?.scriptURL,
      ];
      if (urls.some((u) => typeof u === 'string' && u.includes('dev-sw'))) {
        await reg.unregister();
      } else {
        await reg.update().catch(() => undefined);
      }
    }
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatusState>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  // Bearer token kept strictly in JS memory (never in localStorage/sessionStorage);
  // cross-reload persistence is handled by the HttpOnly burkit_session server cookie.
  const [token, setToken] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [backendUnavailable, setBackendUnavailable] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [offlineCachedUser, setOfflineCachedUser] = useState<AuthUser | null>(readOfflineCachedUser);

  const tokenRef = useRef<string | null>(null);
  const statusRef = useRef<AuthStatusState>('loading');
  const inFlightRefreshRef = useRef<Promise<void> | null>(null);

  statusRef.current = status;

  const setMemoryToken = useCallback((nextToken: string | null) => {
    tokenRef.current = nextToken;
    setToken(nextToken);
  }, []);

  const refreshStatus = useCallback(
    async (manual = false) => {
      if (inFlightRefreshRef.current) {
        return inFlightRefreshRef.current;
      }

      const task = (async () => {
        const startedAt = Date.now();
        setRetrying(true);

        if (manual) {
          await cleanupLegacyDevServiceWorkers();
        }

        let lastErrorOrBadStatus = false;
        let sawStaticOrMissingBackend = false;

        for (let attempt = 0; attempt < RETRY_DELAYS_MS.length; attempt += 1) {
          const delay = RETRY_DELAYS_MS[attempt];
          if (delay > 0) {
            await new Promise((resolve) => setTimeout(resolve, delay));
          }

          try {
            const headers: Record<string, string> = {
              'X-Requested-With': 'XMLHttpRequest',
            };
            if (tokenRef.current) {
              headers.Authorization = `Bearer ${tokenRef.current}`;
            }

            const res = await fetchWithTimeout(`/api/auth/status?_ts=${Date.now()}`, {
              method: 'GET',
              credentials: 'include',
              headers,
              cache: 'no-store',
            });

            const contentType = res.headers.get('content-type') || '';
            if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
              sawStaticOrMissingBackend = true;
              lastErrorOrBadStatus = true;
              break;
            }

            if (!res.ok) {
              lastErrorOrBadStatus = true;
              continue;
            }

            const data = (await res.json()) as {
              setupRequired?: boolean;
              authenticated?: boolean;
              user?: AuthUser | null;
              token?: string | null;
            };

            setBackendUnavailable(false);
            setIsOfflineMode(false);

            if (data.setupRequired) {
              setMemoryToken(null);
              setUser(null);
              clearOfflineCachedUser();
              setOfflineCachedUser(null);
              setStatus('setup_required');
              return;
            }

            if (data.authenticated && data.user) {
              const normalized = normalizeAuthUser(data.user);
              if (typeof data.token === 'string' && data.token) {
                setMemoryToken(data.token);
              }
              setUser(normalized);
              saveOfflineCachedUser(normalized);
              setOfflineCachedUser(normalized);
              setStatus('authenticated');
              return;
            }

            setMemoryToken(null);
            setUser(null);
            clearOfflineCachedUser();
            setOfflineCachedUser(null);
            setStatus('unauthenticated');
            return;
          } catch {
            lastErrorOrBadStatus = true;
          }
        }

        if (lastErrorOrBadStatus) {
          if (manual) {
            const elapsed = Date.now() - startedAt;
            if (elapsed < 350) {
              await new Promise((resolve) => setTimeout(resolve, 350 - elapsed));
            }
          }

          const cached = readOfflineCachedUser();
          const browserOffline =
            typeof navigator !== 'undefined' && navigator.onLine === false;

          if (statusRef.current === 'authenticated') {
            return;
          }

          if (browserOffline && cached) {
            setUser(cached);
            setIsOfflineMode(true);
            setStatus('authenticated');
            return;
          }

          setBackendUnavailable(sawStaticOrMissingBackend);
          setStatus('offline_error');
        }
      })().finally(() => {
        inFlightRefreshRef.current = null;
        setRetrying(false);
      });

      inFlightRefreshRef.current = task;
      return task;
    },
    [setMemoryToken]
  );

  useEffect(() => {
    void refreshStatus(false);
  }, [refreshStatus]);

  useEffect(() => {
    const handleOnline = () => {
      void refreshStatus(false);
    };
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [refreshStatus]);

  const setupAdmin = useCallback(
    async (username: string, password: string): Promise<AuthActionResult> => {
      try {
        const res = await fetchWithTimeout('/api/auth/setup', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
          body: JSON.stringify({ username, password }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          token?: string;
          user?: AuthUser;
          error?: string;
        };
        if (!res.ok || !data.token || !data.user) {
          if (res.status === 409) {
            await refreshStatus(false);
          }
          return { ok: false, error: data.error || 'Setup failed' };
        }
        const normalized = normalizeAuthUser(data.user);
        setMemoryToken(data.token);
        setUser(normalized);
        saveOfflineCachedUser(normalized);
        setOfflineCachedUser(normalized);
        setIsOfflineMode(false);
        setStatus('authenticated');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error' };
      }
    },
    [refreshStatus, setMemoryToken]
  );

  const login = useCallback(
    async (username: string, password: string): Promise<AuthActionResult> => {
      try {
        const res = await fetchWithTimeout('/api/auth/login', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
          },
          body: JSON.stringify({ username, password }),
        });
        const contentType = res.headers.get('content-type') || '';
        const isJson = contentType.includes('application/json');
        const data = (isJson ? await res.json().catch(() => ({})) : {}) as {
          token?: string;
          user?: AuthUser;
          error?: string;
        };
        if (!isJson || res.status === 404 || res.status === 405 || res.status >= 500) {
          return { ok: false, error: '__server_unavailable__' };
        }
        if (!res.ok || !data.token || !data.user) {
          if (res.status === 409) {
            await refreshStatus(false);
          }
          if (res.status === 429) {
            return { ok: false, error: '__rate_limited__' };
          }
          return { ok: false, error: data.error || 'Invalid credentials' };
        }
        const normalized = normalizeAuthUser(data.user);
        setMemoryToken(data.token);
        setUser(normalized);
        saveOfflineCachedUser(normalized);
        setOfflineCachedUser(normalized);
        setBackendUnavailable(false);
        setIsOfflineMode(false);
        setStatus('authenticated');
        return { ok: true };
      } catch {
        return { ok: false, error: '__network__' };
      }
    },
    [refreshStatus, setMemoryToken]
  );

  const logout = useCallback(async () => {
    const activeToken = tokenRef.current;
    setMemoryToken(null);
    setUser(null);
    setIsOfflineMode(false);
    clearOfflineCachedUser();
    setOfflineCachedUser(null);
    setStatus('unauthenticated');

    try {
      const headers: Record<string, string> = {
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (activeToken) {
        headers.Authorization = `Bearer ${activeToken}`;
      }
      await fetchWithTimeout('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers,
      });
    } catch {
      // ignore network failure during manual logout
    }
  }, [setMemoryToken]);

  const openManualLogin = useCallback(() => {
    setIsOfflineMode(false);
    setStatus('unauthenticated');
  }, []);

  const continueOffline = useCallback(() => {
    const cached = readOfflineCachedUser();
    if (!cached) return;
    setUser(cached);
    setIsOfflineMode(true);
    setStatus('authenticated');
  }, []);

  const authFetch = useCallback(
    async (input: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (!headers.has('X-Requested-With')) {
        headers.set('X-Requested-With', 'XMLHttpRequest');
      }
      if (tokenRef.current && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${tokenRef.current}`);
      }
      const res = await fetch(input, {
        ...init,
        credentials: 'include',
        headers,
      });
      if (res.status === 401) {
        setMemoryToken(null);
        setUser(null);
        setIsOfflineMode(false);
        clearOfflineCachedUser();
        setOfflineCachedUser(null);
        setStatus('unauthenticated');
      }
      return res;
    },
    [setMemoryToken]
  );

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        token,
        retrying,
        backendUnavailable,
        isOfflineMode,
        canContinueOffline: Boolean(offlineCachedUser),
        offlineCachedUser,
        refreshStatus,
        setupAdmin,
        login,
        logout,
        openManualLogin,
        continueOffline,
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
