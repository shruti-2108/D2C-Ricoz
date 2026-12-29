"use client";
import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import { api } from "./api";
export interface User { id: string; fullName: string; email: string; phone: string }
interface Ctx { user: User | null; loading: boolean; login: (email: string, password: string) => Promise<void>; signup: (d: Record<string, string>) => Promise<void>; logout: () => Promise<void>; setUser: (u: User) => void }
const AuthCtx = createContext<Ctx | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null), [loading, setLoading] = useState(true);
  useEffect(() => { api<{ data: User }>("/auth/me").then((r) => setUser(r.data)).catch(() => setUser(null)).finally(() => setLoading(false)); }, []); // restores login after refresh
  const login = useCallback(async (email: string, password: string) => setUser((await api<{ data: User }>("/auth/login", { body: { email, password } })).data), []);
  const signup = useCallback(async (d: Record<string, string>) => setUser((await api<{ data: User }>("/auth/signup", { body: d })).data), []);
  const logout = useCallback(async () => { await api("/auth/logout", { method: "POST", body: {} }).catch(() => {}); setUser(null); }, []);
  return <AuthCtx.Provider value={{ user, loading, login, signup, logout, setUser }}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => { const c = useContext(AuthCtx); if (!c) throw new Error("AuthProvider missing"); return c; };
