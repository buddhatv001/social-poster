import { Router } from "express";
import { q, q1 } from "../db/index.js";

export const externalRouter = Router();

externalRouter.get("/health", (_req, res) => {
  res.json({ ok: true, ts: Date.now() });
});

externalRouter.get("/accounts", async (req, res) => {
  const platform = req.query.platform as string | undefined;
  const cond: string[] = ["enabled=true"];
  const params: any[] = [];
  if (platform) {
    params.push(platform);
    cond.push(`platform=$${params.length}`);
  }
  const rows = await q(
    `SELECT id, platform, username, health_status, posts_today FROM accounts WHERE ${cond.join(" AND ")} ORDER BY id`,
    params,
  );
  res.json(rows);
});

externalRouter.post("/post", async (req, res) => {
  const { platform, message, accountIds, scheduledAt, assetIds, source } = req.body ?? {};
  if (!platform || !message || !Array.isArray(accountIds) || accountIds.length === 0) {
    return res.status(400).json({ error: "missing platform/message/accountIds" });
  }
  const at = scheduledAt ? new Date(scheduledAt) : new Date();
  const inserted: number[] = [];
  for (const id of accountIds) {
    const a = await q1<any>(`SELECT id, platform FROM accounts WHERE id=$1`, [id]);
    if (!a || a.platform !== platform) continue;
    const row = await q1(
      `INSERT INTO scheduled_posts (account_id, platform, caption, asset_ids, scheduled_at, source)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [
        id,
        platform,
        message,
        JSON.stringify(assetIds ?? []),
        at,
        source ?? "external",
      ],
    );
    if (row) inserted.push((row as any).id);
  }
  res.json({ scheduledAt: at.toISOString(), count: inserted.length, ids: inserted });
});
