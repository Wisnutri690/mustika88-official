import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  clearInMemoryCsrfToken,
  getInMemoryCsrfToken,
  setUnauthorizedHandler,
} from '../services/api';
import {
  fetchCsrfToken,
  getMe,
  loginAdmin,
  logoutAdmin,
} from '../services/auth.service';
import { getUnreadNotificationCount } from '../services/dashboard.service';
import type { AdminProfile, LoginPayload } from '../types/auth';

interface AuthContextValue {
  admin: AdminProfile | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  unreadCount: number;
  login: (payload: LoginPayload) => Promise<AdminProfile>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  refreshUnreadCount: () => Promise<void>;
  syncUnreadCount: (count: number) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isSelfSyncingUnreadRoute(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const path = window.location.pathname.replace(/\/+$/, '');
  return path === '/admin' || path === '/admin/notifications';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const handleUnauthorized = useCallback(() => {
    clearInMemoryCsrfToken();
    setAdmin(null);
    setUnreadCount(0);
  }, []);

  const syncUnreadCount = useCallback((count: number) => {
    setUnreadCount(Math.max(0, count));
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const count = await getUnreadNotificationCount();
      setUnreadCount(count);
    } catch {
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const profile = await getMe();
      setAdmin(profile);
      if (!getInMemoryCsrfToken()) {
        void fetchCsrfToken().catch(() => null);
      }
      if (!isSelfSyncingUnreadRoute()) {
        void refreshUnreadCount();
      }
    } catch {
      handleUnauthorized();
    }
  }, [handleUnauthorized, refreshUnreadCount]);

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized);
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [handleUnauthorized]);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      // Jangan panggil /auth/me pada halaman publik murni kecuali /admin atau /login
      if (typeof window !== 'undefined') {
        const path = window.location.pathname;
        if (!path.startsWith('/admin') && path !== '/login') {
          if (active) {
            setIsBootstrapping(false);
          }
          return;
        }
      }

      try {
        const profile = await getMe();
        if (!active) {
          return;
        }
        setAdmin(profile);
        setIsBootstrapping(false);

        if (!getInMemoryCsrfToken()) {
          void fetchCsrfToken().catch(() => null);
        }
        if (!isSelfSyncingUnreadRoute()) {
          void refreshUnreadCount();
        }
      } catch {
        if (active) {
          clearInMemoryCsrfToken();
          setAdmin(null);
          setUnreadCount(0);
          setIsBootstrapping(false);
        }
      }
    };

    void bootstrap();

    return () => {
      active = false;
    };
  }, [refreshUnreadCount]);

  const login = useCallback(
    async (payload: LoginPayload): Promise<AdminProfile> => {
      const result = await loginAdmin(payload);
      setAdmin(result.admin);
      return result.admin;
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutAdmin();
    } finally {
      handleUnauthorized();
    }
  }, [handleUnauthorized]);

  const value = useMemo<AuthContextValue>(
    () => ({
      admin,
      isAuthenticated: admin !== null,
      isBootstrapping,
      unreadCount,
      login,
      logout,
      refreshSession,
      refreshUnreadCount,
      syncUnreadCount,
    }),
    [
      admin,
      isBootstrapping,
      unreadCount,
      login,
      logout,
      refreshSession,
      refreshUnreadCount,
      syncUnreadCount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
