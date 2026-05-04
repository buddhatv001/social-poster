import { Router } from "express";
import { q, q1 } from "../db/index.js";
import { postsAllowedToday, spreadTimes } from "../services/warmup.js";
import { pickCaption, renderCaption } from "../services/captions.js";

export const campaignsRouter = Router();

campaignsRouter.get("/", async (_req, res) => {
  const rows = await q(`SELECT * FROM campaigns ORDER BY created_at DESC`);
  res.json(rows);
});

campaignsRouter.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const c = await q1(`SELECT * FROM campaigns WHERE id=$1`, [id]);
  if (!c) return res.status(404).json({ error: "not found" });
  const accounts = await q(
    `SELECT a.* FROM campaign_accounts ca JOIN accounts a ON a.id=ca.account_id WHERE ca.campaign_id=$1 ORDER BY a.id`,
    [id],
  );
  const captions = await q(
    `SELECT * FROM caption_variants WHERE campaign_id=$1 ORDER BY platform, id`,
    [id],
  );
  res.json({ campaign: c, accounts, captions });
});

campaignsRouter.post("/", async (req, res) => {
  const { name, description, rampSchedule, placeholders, minDelaySec, maxDelaySec } =
    req.body ?? {};
  if (!name) return res.status(400).json({ error: "missing name" });
  const row = await q1(
    `INSERT INTO campaigns (name, description, ramp_schedule, placeholders, min_delay_sec, max_delay_sec)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [
      name,
      description ?? null,
      JSON.stringify(rampSchedule ?? [3, 4, 5, 6, 7, 8, 9]),
      JSON.stringify(placeholders ?? {}),
      minDelaySec ?? 45,
      maxDelaySec ?? 180,
    ],
  );
  res.json(row);
});

campaignsRouter.patch("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const patch = req.body ?? {};
  const sets: string[] = [];
  const params: any[] = [];
  const map: Record<string, string> = {
    rampSchedule: "ramp_schedule",
    minDelaySec: "min_delay_sec",
    maxDelaySec: "max_delay_sec",
  };
  for (const [k, v] of Object.entries(patch)) {
    const col = map[k] ?? k;
    const val =
      ["ramp_schedule", "placeholders"].includes(col) ? JSON.stringify(v) : v;
    params.push(val);
    sets.push(`${col}=$${params.length}`);
  }
  if (sets.length === 0) return res.json({ ok: true });
  params.push(id);
  await q(
    `UPDATE campaigns SET ${sets.join(", ")}, updated_at=now() WHERE id=$${params.length}`,
    params,
  );
  res.json({ ok: true });
});

campaignsRouter.delete("/:id", async (req, res) => {
  await q(`DELETE FROM campaigns WHERE id=$1`, [Number(req.params.id)]);
  res.json({ ok: true });
});

campaignsRouter.post("/:id/accounts", async (req, res) => {
  const id = Number(req.params.id);
  const { accountIds } = req.body ?? {};
  if (!Array.isArray(accountIds)) return res.status(400).json({ error: "accountIds[]" });
  await q(`DELETE FROM campaign_accounts WHERE campaign_id=$1`, [id]);
  for (const accId of accountIds) {
    await q(
      `INSERT INTO campaign_accounts (campaign_id, account_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
      [id, accId],
    );
  }
  res.json({ ok: true, count: accountIds.length });
});

campaignsRouter.post("/:id/captions", async (req, res) => {
  const id = Number(req.params.id);
  const { platform, text } = req.body ?? {};
  if (!platform || !text) return res.status(400).json({ error: "missing fields" });
  const row = await q1(
    `INSERT INTO caption_variants (campaign_id, platform, text) VALUES ($1,$2,$3) RETURNING *`,
    [id, platform, text],
  );
  res.json(row);
});

campaignsRouter.delete("/captions/:capId", async (req, res) => {
  await q(`DELETE FROM caption_variants WHERE id=$1`, [Number(req.params.capId)]);
  res.json({ ok: true });
});

/** Plan all posts for a single day for every account in this campaign. */
campaignsRouter.post("/:id/plan-day", async (req, res) => {
  const id = Number(req.params.id);
  const { date, dryRun } = req.body ?? {};
  const target = date ? new Date(date) : new Date();
  const c = await q1<any>(`SELECT * FROM campaigns WHERE id=$1`, [id]);
  if (!c) return res.status(404).json({ error: "not found" });
  const accounts = await q<any>(
    `SELECT a.* FROM campaign_accounts ca JOIN accounts a ON a.id=ca.account_id
     WHERE ca.campaign_id=$1 AND a.enabled=true AND a.health_status NOT IN ('banned','token_expired')`,
    [id],
  );
  const captionsByPlatform = new Map<string, string[]>();
  const caps = await q<any>(
    `SELECT platform, text FROM caption_variants WHERE campaign_id=$1`,
    [id],
  );
  for (const r of caps) {
    const arr = captionsByPlatform.get(r.platform) ?? [];
    arr.push(r.text);
    captionsByPlatform.set(r.platform, arr);
  }
  const ramp = Array.isArray(c.ramp_schedule) ? c.ramp_schedule : [3, 4, 5, 6, 7, 8, 9];
  const ph = c.placeholders ?? {};
  let planned = 0;
  for (const a of accounts) {
    const allowed = await postsAllowedToday(a.id, ramp);
    const slots = spreadTimes(target, allowed);
    const caps = captionsByPlatform.get(a.platform) ?? [];
    if (caps.length === 0) continue;
    for (let i = 0; i < slots.length; i++) {
      const tpl = pickCaption(caps, a.id, i);
      const rendered = renderCaption(tpl, ph);
      if (dryRun) {
        planned++;
        continue;
      }
      await q(
        `INSERT INTO scheduled_posts (campaign_id, account_id, platform, caption, asset_ids, scheduled_at, source)
         VALUES ($1,$2,$3,$4,$5,$6,'campaign')`,
        [id, a.id, a.platform, rendered, JSON.stringify([]), slots[i]],
      );
      planned++;
    }
  }
  res.json({
    planned,
    date: target.toISOString().slice(0, 10),
    dryRun: !!dryRun,
  });
});
