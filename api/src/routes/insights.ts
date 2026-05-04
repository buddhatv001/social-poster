import { Router } from "express";
import { q, q1 } from "../db/index.js";
import { notifyTelegram } from "../services/telegram.js";
import { tick } from "../services/scheduler.js";

export const insightsRouter = Router();

insightsRouter.get("/dashboard", async (_req, res) => {
  const accountsByPlatform = await q(`
    SELECT platform,
      COUNT(*) AS total,
      SUM(CASE WHEN health_status='healthy' THEN 1 ELSE 0 END) AS healthy
    FROM accounts GROUP BY platform`);
  const scheduled = await q1<{ c: string }>(
    `SELECT COUNT(*)::int AS c FROM scheduled_posts WHERE status='pending'`,
  );
  const running = await q1<{ c: string }>(
    `SELECT COUNT(*)::int AS c FROM scheduled_posts WHERE status='running'`,
  );
  const successesLast24h = await q1<{ c: string }>(
    `SELECT COUNT(*)::int AS c FROM scheduled_posts WHERE status='succeeded' AND updated_at > now() - interval '1 day'`,
  );
  const failsLast24h = await q1<{ c: string }>(
    `SELECT COUNT(*)::int AS c FROM scheduled_posts WHERE status='failed' AND updated_at > now() - interval '1 day'`,
  );
  res.json({
    accountsByPlatform,
    scheduled: Number(scheduled?.c ?? 0),
    running: Number(running?.c ?? 0),
    successesLast24h: Number(successesLast24h?.c ?? 0),
    failsLast24h: Number(failsLast24h?.c ?? 0),
  });
});

insightsRouter.get("/platform-stats", async (req, res) => {
  const days = Math.min(Math.max(parseInt((req.query.days as string) ?? "7", 10) || 7, 1), 90);
  const rows = await q(
    `SELECT platform, status, COUNT(*)::int AS c
     FROM scheduled_posts
     WHERE updated_at > now() - ($1::int * interval '1 day')
     GROUP BY platform, status
     ORDER BY platform`,
    [days],
  );
  res.json(rows);
});

insightsRouter.get("/logs", async (req, res) => {
  const platform = req.query.platform as string | undefined;
  const level = req.query.level as string | undefined;
  const limit = Math.min(parseInt((req.query.limit as string) ?? "500", 10) || 500, 5000);
  const cond: string[] = [];
  const params: any[] = [];
  if (platform) {
    params.push(platform);
    cond.push(`platform=$${params.length}`);
  }
  if (level) {
    params.push(level);
    cond.push(`level=$${params.length}`);
  }
  const where = cond.length ? `WHERE ${cond.join(" AND ")}` : "";
  params.push(limit);
  const rows = await q(
    `SELECT * FROM post_logs ${where} ORDER BY created_at DESC LIMIT $${params.length}`,
    params,
  );
  res.json(rows);
});

export const settingsRouter = Router();

settingsRouter.post("/test-telegram", async (_req, res) => {
  const ok = await notifyTelegram(
    "*Social Poster* — test message from Settings page.",
  );
  res.json({ ok });
});

settingsRouter.post("/tick-now", async (_req, res) => {
  const result = await tick();
  res.json(result);
});

settingsRouter.get("/", async (_req, res) => {
  const rows = await q(`SELECT key, value FROM settings`);
  res.json(rows);
});

settingsRouter.put("/:key", async (req, res) => {
  const key = req.params.key;
  const value = req.body ?? {};
  await q(
    `INSERT INTO settings (key, value) VALUES ($1,$2)
     ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=now()`,
    [key, JSON.stringify(value)],
  );
  res.json({ ok: true });
});
