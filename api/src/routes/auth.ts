import { Router } from "express";
import { loginUser, signSession, SESSION_COOKIE } from "../auth.js";

export const authRouter = Router();

authRouter.post("/login", async (req, res) => {
  const { username, password } = req.body ?? {};
  if (!username || !password) return res.status(400).json({ error: "missing fields" });
  const u = await loginUser(username, password);
  if (!u) return res.status(401).json({ error: "invalid credentials" });
  const token = await signSession(u.id, u.username);
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 30 * 24 * 3600 * 1000,
  });
  res.json({ ok: true, user: u });
});

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(SESSION_COOKIE);
  res.json({ ok: true });
});

authRouter.get("/me", (req, res) => {
  res.json({ user: (req as any).user ?? null });
});
