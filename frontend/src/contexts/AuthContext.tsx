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
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const handleUnauthorized = useCallback(() => {
    clearInMemoryCsrfToken();
    setAdmin(null);
    setUnreadCount(0);
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const count = await getUnreadNotificationCount();
      setUnreadCount(count);
    } catch {
      // Abaikan error non-kritis pada badge count agar tidak mengganggu UI utama
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const profile = await getMe();
      setAdmin(profile);
      await Promise.all([
        fetchCsrfToken().catch(() => null),
        refreshUnreadCount(),
      ]);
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
      try {
        const profile = await getMe();
        if (!active) {
          return;
        }
        setAdmin(profile);
        await Promise.all([
          fetchCsrfToken().catch(() => null),
          refreshUnreadCount(),
        ]);
      } catch {
        if (active) {
          clearInMemoryCsrfToken();
          setAdmin(null);
          setUnreadCount(0);
        }
      } finally {
        if (active) {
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
      void refreshUnreadCount();
      return result.admin;
    },
    [refreshUnreadCount]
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
    }),
    [
      admin,
      isBootstrapping,
      unreadCount,
      login,
      logout,
      refreshSession,
      refreshUnreadCount,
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
