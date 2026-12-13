"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api";

export interface AdminUser { id: string; email: string; name?: string; role: "admin" }
interface Ctx { token: string | null; user: AdminUser | null; ready: boolean; can: (perm: string) => boolean; login: (email: string, password: string) => Promise<void>; logout: () => void }

const AuthCtx = createContext<Ctx>(null as unknown as Ctx);
export const useAuth = () => useContext(AuthCtx);
const KEY = "gopal.admin.auth";

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ token: string | null; user: AdminUser | null; ready: boolean }>({ token: null, user: null, ready: false });
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null"); // session only: closes with the tab
      setState({ token: saved?.token ?? null, user: saved?.user ?? null, ready: true });
    } catch { setState({ token: null, user: null, ready: true }); }
  }, []);

  useEffect(() => {
    if (state.ready && !state.token && path !== "/login") router.replace("/login");
  }, [state.ready, state.token, path, router]);

  const login = useCallback(async (email: string, password: string) => {
    const r = await api<{ token: string; user: AdminUser }>("/auth/admin/login", { body: { email, password } });
    sessionStorage.setItem(KEY, JSON.stringify(r));
    setState({ token: r.token, user: r.user, ready: true });
    router.replace("/");
  }, [router]);

  const logout = useCallback(() => {
    sessionStorage.removeItem(KEY);
    setState({ token: null, user: null, ready: true });
    router.replace("/login");
  }, [router]);

  const value = useMemo<Ctx>(() => ({
    ...state, login, logout,
    can: () => state.user?.role === "admin", // single role: the owner can use every module
  }), [state, login, logout]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
