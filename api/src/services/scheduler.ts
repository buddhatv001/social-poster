import { q, q1, tx } from "../db/index.js";
import { CONFIG } from "../config.js";
import { log } from "../log.js";
import { POSTERS } from "./posters/index.js";
import { notifyTelegram } from "./telegram.js";

const BACKOFF_LADDER_SEC = [60, 300, 1800, 7200, 28800];

function jitter(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function logEvent(opts: {
  scheduledPostId?: number | null;
  accountId?: number | null;
  platform: string;
  level: "info" | "warn" | "error";
  message: string;
  data?: any;
}) {
  await q(
    "INSERT INTO post_logs (scheduled_post_id, account_id, platform, level, message, data) VALUES ($1,$2,$3,$4,$5,$6)",
    [
      opts.scheduledPostId ?? null,
      opts.accountId ?? null,
      opts.platform,
      opts.level,
      opts.message,
      opts.data ? JSON.stringify(opts.data) : null,
    ],
  );
}

async function claimDuePosts(limit: number) {
  return await tx(async (c) => {
    const due = await c.query(
      `SELECT id FROM scheduled_posts
       WHERE status = 'pending' AND scheduled_at <= now()
       ORDER BY scheduled_at ASC
       LIMIT $1
       FOR UPDATE SKIP LOCKED`,
      [limit],
    );
    const ids = due.rows.map((r: any) => r.id);
    if (ids.length === 0) return [];
    await c.query(
      `UPDATE scheduled_posts SET status='running', updated_at=now() WHERE id = ANY($1::int[])`,
      [ids],
    );
    const rows = await c.query(
      `SELECT * FROM scheduled_posts WHERE id = ANY($1::int[])`,
      [ids],
    );
    return rows.rows;
  });
}

async function getAccount(accountId: number) {
  return await q1<any>("SELECT * FROM accounts WHERE id=$1", [accountId]);
}

async function resolveAssetUrls(assetIds: number[]): Promise<string[]> {
  if (!assetIds || assetIds.length === 0) return [];
  const rows = await q<{ id: number; url: string }>(
    `SELECT id, url FROM content_assets WHERE id = ANY($1::int[])`,
    [assetIds],
  );
  const m = new Map(rows.map((r) => [r.id, r.url]));
  return assetIds.map((id) => m.get(id)!).filter(Boolean);
}

async function setHealth(
  accountId: number,
  status: string,
  reason: string | null,
) {
  await q(
    `UPDATE accounts SET health_status=$1, health_reason=$2, last_checked_at=now(), updated_at=now() WHERE id=$3`,
    [status, reason, accountId],
  );
}

async function bumpAccountState(
  accountId: number,
  ok: boolean,
  retriable: boolean,
) {
  if (ok) {
    await q(
      `INSERT INTO account_state (account_id, consecutive_failures, last_success_at, next_eligible_at, updated_at)
       VALUES ($1, 0, now(), NULL, now())
       ON CONFLICT (account_id) DO UPDATE SET
         consecutive_failures=0, last_success_at=now(), next_eligible_at=NULL, updated_at=now()`,
      [accountId],
    );
    await q(
      `UPDATE accounts SET posts_today = posts_today + 1, posts_total = posts_total + 1, last_posted_at=now() WHERE id=$1`,
      [accountId],
    );
  } else {
    const cur = await q1<{ consecutive_failures: number }>(
      `SELECT consecutive_failures FROM account_state WHERE account_id=$1`,
      [accountId],
    );
    const failCount = (cur?.consecutive_failures ?? 0) + 1;
    const idx = Math.min(failCount - 1, BACKOFF_LADDER_SEC.length - 1);
    const delay = retriable ? BACKOFF_LADDER_SEC[idx] : null;
    await q(
      `INSERT INTO account_state (account_id, consecutive_failures, last_failure_at, next_eligible_at, updated_at)
       VALUES ($1, $2, now(), $3, now())
       ON CONFLICT (account_id) DO UPDATE SET
         consecutive_failures=$2, last_failure_at=now(), next_eligible_at=$3, updated_at=now()`,
      [
        accountId,
        failCount,
        delay ? new Date(Date.now() + delay * 1000) : null,
      ],
    );
  }
}

async function processOne(p: any) {
  const account = await getAccount(p.account_id);
  if (!account) {
    await q(
      `UPDATE scheduled_posts SET status='failed', last_error=$1, attempts=attempts+1, updated_at=now() WHERE id=$2`,
      ["account missing", p.id],
    );
    return { ok: false };
  }
  const poster = POSTERS[p.platform];
  if (!poster) {
    await q(
      `UPDATE scheduled_posts SET status='failed', last_error=$1, attempts=attempts+1, updated_at=now() WHERE id=$2`,
      [`unsupported platform ${p.platform}`, p.id],
    );
    await logEvent({
      scheduledPostId: p.id,
      accountId: account.id,
      platform: p.platform,
      level: "error",
      message: `Unsupported platform ${p.platform}`,
    });
    return { ok: false };
  }

  const assetUrls = await resolveAssetUrls(
    Array.isArray(p.asset_ids) ? p.asset_ids : [],
  );
  let outcome;
  try {
    outcome = await poster({
      accountId: account.id,
      username: account.username,
      credentials: account.credentials ?? {},
      caption: p.caption,
      assetUrls,
    });
  } catch (e: any) {
    outcome = { ok: false, error: e?.message ?? String(e), retriable: true } as const;
  }

  if (outcome.ok) {
    await q(
      `UPDATE scheduled_posts SET status='succeeded', external_id=$1, external_url=$2, attempts=attempts+1, updated_at=now() WHERE id=$3`,
      [outcome.externalId ?? null, outcome.externalUrl ?? null, p.id],
    );
    await bumpAccountState(account.id, true, false);
    if (account.health_status !== "healthy") {
      await setHealth(account.id, "healthy", null);
    }
    await logEvent({
      scheduledPostId: p.id,
      accountId: account.id,
      platform: p.platform,
      level: "info",
      message: `Posted successfully${outcome.externalUrl ? " → " + outcome.externalUrl : ""}`,
      data: { externalId: outcome.externalId, url: outcome.externalUrl },
    });
    return { ok: true };
  }

  // failure path
  const attempts = (p.attempts ?? 0) + 1;
  const willRetry = outcome.retriable && attempts < BACKOFF_LADDER_SEC.length;
  if (willRetry) {
    const delay = BACKOFF_LADDER_SEC[Math.min(attempts - 1, BACKOFF_LADDER_SEC.length - 1)];
    const next = new Date(Date.now() + delay * 1000);
    await q(
      `UPDATE scheduled_posts SET status='pending', attempts=$1, last_error=$2, scheduled_at=$3, updated_at=now() WHERE id=$4`,
      [attempts, outcome.error.slice(0, 1000), next, p.id],
    );
  } else {
    await q(
      `UPDATE scheduled_posts SET status='failed', attempts=$1, last_error=$2, updated_at=now() WHERE id=$3`,
      [attempts, outcome.error.slice(0, 1000), p.id],
    );
  }
  await bumpAccountState(account.id, false, outcome.retriable);
  if (outcome.health) {
    await setHealth(account.id, outcome.health, outcome.error.slice(0, 200));
  }
  await logEvent({
    scheduledPostId: p.id,
    accountId: account.id,
    platform: p.platform,
    level: "error",
    message: outcome.error,
    data: { willRetry, attempts },
  });
  return { ok: false };
}

export async function tick(): Promise<{ processed: number; ok: number; fail: number }> {
  const due = await claimDuePosts(CONFIG.schedulerBatch);
  let ok = 0;
  let fail = 0;
  for (let i = 0; i < due.length; i++) {
    const p = due[i];
    const r = await processOne(p);
    if (r.ok) ok++;
    else fail++;
    if (i < due.length - 1) {
      const delay = jitter(CONFIG.defaultMinDelaySec, CONFIG.defaultMaxDelaySec);
      log.debug(`[sched] sleeping ${delay}s before next post`);
      await new Promise((r) => setTimeout(r, delay * 1000));
    }
  }
  if (due.length > 0) {
    await notifyTelegram(
      `*Social Poster batch* — ${ok} ✅ / ${fail} ❌ (${due.length} processed)`,
    );
  }
  return { processed: due.length, ok, fail };
}

export async function rolloverDailyCounts() {
  await q(`UPDATE accounts SET posts_today=0 WHERE posts_today > 0`);
}
