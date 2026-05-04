import type { Request, Response, NextFunction } from "express";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { CONFIG } from "./config.js";
import { q1 } from "./db/index.js";

const SECRET = new TextEncoder().encode(CONFIG.jwtSecret);
export const SESSION_COOKIE = "sp_session";

export async function signSession(userId: number, username: string) {
  return await new SignJWT({ uid: userId, u: username })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(SECRET);
}

export async function verifySession(token: string) {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as { uid: number; u: string };
  } catch {
    return null;
  }
}

export async function attachUser(req: Request, _res: Response, next: NextFunction) {
  const token = (req as any).cookies?.[SESSION_COOKIE];
  if (token) {
    const p = await verifySession(token);
    if (p) {
      const u = await q1(
        "SELECT id, username, role FROM users WHERE id=$1",
        [p.uid],
      );
      (req as any).user = u;
    }
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!(req as any).user) {
    return res.status(401).json({ error: "unauthenticated" });
  }
  next();
}

export function requireExternalKey(req: Request, res: Response, next: NextFunction) {
  const key = req.header("x-api-key");
  if (!key || key !== CONFIG.externalApiKey) {
    return res.status(401).json({ error: "invalid api key" });
  }
  next();
}

export async function loginUser(username: string, password: string) {
  const u = await q1<{ id: number; username: string; password_hash: string }>(
    "SELECT id, username, password_hash FROM users WHERE username=$1",
    [username],
  );
  if (!u) return null;
  const ok = await bcrypt.compare(password, u.password_hash);
  if (!ok) return null;
  return { id: u.id, username: u.username };
}
