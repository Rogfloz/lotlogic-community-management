import { useState, useEffect, useCallback, createContext, useContext, ReactNode } from "react";

export type AuthUser = {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: "admin" | "resident";
  residentId: number | null;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
};

type AuthState = {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
};

type AuthContextValue = AuthState & {
  login: (email: string, password: string) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ error?: string }>;
  refetch: () => Promise<void>;
};

const BASE = import.meta.env.BASE_URL ?? "/";
const api = (path: string) => `${BASE}api${path}`;

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, isLoading: true, isAuthenticated: false });

  const fetchMe = useCallback(async () => {
    try {
      const res = await fetch(api("/auth/me"), { credentials: "include" });
      if (res.ok) {
        const user: AuthUser = await res.json();
        setState({ user, isLoading: false, isAuthenticated: true });
      } else {
        setState({ user: null, isLoading: false, isAuthenticated: false });
      }
    } catch {
      setState({ user: null, isLoading: false, isAuthenticated: false });
    }
  }, []);

  useEffect(() => { fetchMe(); }, [fetchMe]);

  const login = useCallback(async (email: string, password: string): Promise<{ error?: string }> => {
    const res = await fetch(api("/auth/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error ?? "Login failed" };
    setState({ user: data.user, isLoading: false, isAuthenticated: true });
    return {};
  }, []);

  const logout = useCallback(async () => {
    await fetch(api("/auth/logout"), { method: "POST", credentials: "include" });
    setState({ user: null, isLoading: false, isAuthenticated: false });
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string): Promise<{ error?: string }> => {
    const res = await fetch(api("/auth/change-password"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error ?? "Failed to change password" };
    await fetchMe();
    return {};
  }, [fetchMe]);

  const value: AuthContextValue = { ...state, login, logout, changePassword, refetch: fetchMe };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
