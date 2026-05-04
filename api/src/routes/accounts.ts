import { Router } from "express";
import { q, q1 } from "../db/index.js";
import { proxySessionFor } from "../services/proxy.js";

export const accountsRouter = Router();

accountsRouter.get("/", async (req, res) => {
  const platform = req.query.platform as string | undefined;
  const search = req.query.search as string | undefined;
  const limit = Math.min(parseInt((req.query.limit as string) ?? "1000", 10) || 1000, 5000);
  const cond: string[] = [];
  const params: any[] = [];
  if (platform) {
    params.push(platform);
    cond.push(`platform=$${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    cond.push(`(username ILIKE $${params.length} OR email ILIKE $${params.length})`);
  }
  const where = cond.length ? `WHERE ${cond.join(" AND ")}` : "";
  params.push(limit);
  const rows = await q(
    `SELECT id, platform, username, email, display_name, health_status, health_reason, enabled,
            posts_today, posts_total, last_posted_at, last_checked_at, created_at, updated_at
     FROM accounts ${where} ORDER BY id DESC LIMIT $${params.length}`,
    params,
  );
  res.json(rows);
});

accountsRouter.post("/", async (req, res) => {
  const { platform, username, email, credentials, displayName, enabled } = req.body ?? {};
  if (!platform || !username) return res.status(400).json({ error: "missing fields" });
  try {
    const row = await q1(
      `INSERT INTO accounts (platform, username, email, display_name, credentials, enabled, proxy_session_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [
        platform,
        username,
        email ?? null,
        displayName ?? null,
        JSON.stringify(credentials ?? {}),
        enabled ?? true,
        proxySessionFor(0),
      ],
    );
    if (row) {
      await q(`UPDATE accounts SET proxy_session_id=$1 WHERE id=$2`, [
        proxySessionFor((row as any).id),
        (row as any).id,
      ]);
    }
    res.json(row);
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "insert failed" });
  }
});

accountsRouter.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const fields = req.body ?? {};
  const sets: string[] = [];
  const params: any[] = [];
  for (const [k, v] of Object.entries(fields)) {
    const col =
      k === "displayName"
        ? "display_name"
        : k === "healthStatus"
          ? "health_status"
          : k === "healthReason"
            ? "health_reason"
            : k;
    params.push(k === "credentials" ? JSON.stringify(v) : v);
    sets.push(`${col}=$${params.length}`);
  }
  if (sets.length === 0) return res.json({ ok: true });
  params.push(id);
  await q(
    `UPDATE accounts SET ${sets.join(", ")}, updated_at=now() WHERE id=$${params.length}`,
    params,
  );
  res.json({ ok: true });
});

accountsRouter.delete("/:id", async (req, res) => {
  await q(`DELETE FROM accounts WHERE id=$1`, [Number(req.params.id)]);
  res.json({ ok: true });
});

accountsRouter.post("/import", async (req, res) => {
  const { platform, rows } = req.body ?? {};
  if (!platform || !Array.isArray(rows)) {
    return res.status(400).json({ error: "missing platform or rows[]" });
  }
  let inserted = 0;
  for (const r of rows) {
    const username = r.username;
    if (!username) continue;
    try {
      const row = await q1(
        `INSERT INTO accounts (platform, username, email, credentials, enabled)
         VALUES ($1,$2,$3,$4,true)
         ON CONFLICT (platform, username) DO UPDATE SET
           email=EXCLUDED.email, credentials=EXCLUDED.credentials, updated_at=now()
         RETURNING id`,
        [platform, username, r.email ?? null, JSON.stringify(r.credentials ?? {})],
      );
      if (row) {
        await q(`UPDATE accounts SET proxy_session_id=$1 WHERE id=$2`, [
          proxySessionFor((row as any).id),
          (row as any).id,
        ]);
      }
      inserted++;
    } catch {
      /* skip */
    }
  }
  res.json({ inserted });
});
