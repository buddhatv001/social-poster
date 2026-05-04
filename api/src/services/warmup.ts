import { q, q1 } from "../db/index.js";

const DEFAULT_RAMP = [3, 4, 5, 6, 7, 8, 9];

export async function postsAllowedToday(
  accountId: number,
  ramp: number[] = DEFAULT_RAMP,
): Promise<number> {
  const acct = await q1<{ warmup_started_at: string | null }>(
    `SELECT warmup_started_at FROM accounts WHERE id=$1`,
    [accountId],
  );
  if (!acct?.warmup_started_at) {
    // start warm-up now
    await q(
      `UPDATE accounts SET warmup_started_at=now() WHERE id=$1`,
      [accountId],
    );
    return ramp[0];
  }
  const start = new Date(acct.warmup_started_at).getTime();
  const days = Math.floor((Date.now() - start) / (24 * 3600 * 1000));
  const idx = Math.min(days, ramp.length - 1);
  return ramp[idx];
}

export function spreadTimes(target: Date, count: number): Date[] {
  // Spread `count` posts across the working window (08:00 - 22:00 local) for `target`
  const day = new Date(target);
  day.setHours(0, 0, 0, 0);
  const start = new Date(day.getTime() + 8 * 3600 * 1000).getTime();
  const end = new Date(day.getTime() + 22 * 3600 * 1000).getTime();
  const span = end - start;
  if (count <= 0) return [];
  const out: Date[] = [];
  for (let i = 0; i < count; i++) {
    const slot = start + (span * i) / count;
    const jit = (Math.random() - 0.5) * (span / count) * 0.6;
    out.push(new Date(Math.max(start, Math.min(end, slot + jit))));
  }
  return out;
}
