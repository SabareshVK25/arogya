import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";

import { api, tokenStore } from "../lib/api";
import type { Role, User } from "../types";

interface AuthContextValue {
  user: User | null;
  role: Role | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: unknown) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.accessToken));

  const refreshUser = useCallback(async () => {
    if (!tokenStore.accessToken) {
      setLoading(false);
      return;
    }
    try {
      setUser(await api.me());
    } catch {
      tokenStore.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await api.login(email, password);
    if (!tokens.access_token || !tokens.refresh_token) {
      throw new Error("Login did not return a valid session");
    }
    tokenStore.set({ access_token: tokens.access_token, refresh_token: tokens.refresh_token });
    setUser(tokens.user);
  }, []);

  const register = useCallback(async (payload: unknown) => {
    const tokens = await api.register(payload);
    if (tokens.access_token && tokens.refresh_token) {
      tokenStore.set({ access_token: tokens.access_token, refresh_token: tokens.refresh_token });
      setUser(tokens.user);
      return;
    }
    tokenStore.clear();
    setUser(null);
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      role: user?.role ?? null,
      loading,
      login,
      register,
      logout,
      refreshUser,
    }),
    [loading, login, logout, refreshUser, register, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
