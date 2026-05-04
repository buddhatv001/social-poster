import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api";

type User = { id: number; username: string; role: string } | null;
type AuthCtx = {
  user: User;
  loading: boolean;
  refresh: () => Promise<void>;
  login: (u: string, p: string) => Promise<boolean>;
  logout: () => Promise<void>;
};
const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const r = await api.get("/auth/me");
      setUser(r.data?.user ?? null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  async function login(username: string, password: string) {
    try {
      const r = await api.post("/auth/login", { username, password });
      setUser(r.data?.user ?? null);
      return true;
    } catch {
      return false;
    }
  }

  async function logout() {
    await api.post("/auth/logout");
    setUser(null);
  }

  return <Ctx.Provider value={{ user, loading, refresh, login, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("AuthProvider missing");
  return c;
}
