import { Router } from "express";
import { q, q1 } from "../db/index.js";

export const schedulesRouter = Router();

schedulesRouter.get("/", async (req, res) => {
  const status = req.query.status as string | undefined;
  const platform = req.query.platform as string | undefined;
  const fromDate = req.query.fromDate as string | undefined;
  const toDate = req.query.toDate as string | undefined;
  const accountId = req.query.accountId ? Number(req.query.accountId) : undefined;
  const limit = Math.min(parseInt((req.query.limit as string) ?? "500", 10) || 500, 5000);

  const cond: string[] = [];
  const params: any[] = [];
  if (status) {
    params.push(status);
    cond.push(`status=$${params.length}`);
  }
  if (platform) {
    params.push(platform);
    cond.push(`platform=$${params.length}`);
  }
  if (accountId) {
    params.push(accountId);
    cond.push(`account_id=$${params.length}`);
  }
  if (fromDate) {
    params.push(new Date(fromDate));
    cond.push(`scheduled_at >= $${params.length}`);
  }
  if (toDate) {
    params.push(new Date(toDate));
    cond.push(`scheduled_at < $${params.length}`);
  }
  const where = cond.length ? `WHERE ${cond.join(" AND ")}` : "";
  params.push(limit);
  const rows = await q(
    `SELECT * FROM scheduled_posts ${where} ORDER BY scheduled_at ASC LIMIT $${params.length}`,
    params,
  );
  res.json(rows);
});

schedulesRouter.post("/", async (req, res) => {
  const { campaignId, accountId, platform, caption, assetIds, scheduledAt, source } = req.body ?? {};
  if (!accountId || !platform || !caption || !scheduledAt) {
    return res.status(400).json({ error: "missing fields" });
  }
  const row = await q1(
    `INSERT INTO scheduled_posts (campaign_id, account_id, platform, caption, asset_ids, scheduled_at, source)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [
      campaignId ?? null,
      accountId,
      platform,
      caption,
      JSON.stringify(assetIds ?? []),
      new Date(scheduledAt),
      source ?? "manual",
    ],
  );
  res.json(row);
});

schedulesRouter.post("/:id/cancel", async (req, res) => {
  await q(
    `UPDATE scheduled_posts SET status='cancelled', updated_at=now() WHERE id=$1 AND status IN ('pending','failed')`,
    [Number(req.params.id)],
  );
  res.json({ ok: true });
});

schedulesRouter.post("/:id/retry", async (req, res) => {
  await q(
    `UPDATE scheduled_posts SET status='pending', scheduled_at=now(), attempts=0, last_error=NULL, updated_at=now() WHERE id=$1`,
    [Number(req.params.id)],
  );
  res.json({ ok: true });
});
