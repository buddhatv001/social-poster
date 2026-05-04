import cron from "node-cron";
import { CONFIG } from "./config.js";
import { log } from "./log.js";
import { rolloverDailyCounts, tick } from "./services/scheduler.js";

let running = false;

async function safeTick() {
  if (running) {
    log.debug("[worker] tick already running, skipping");
    return;
  }
  running = true;
  try {
    const r = await tick();
    if (r.processed > 0) log.info(`[worker] tick processed=${r.processed} ok=${r.ok} fail=${r.fail}`);
  } catch (e: any) {
    log.error("[worker] tick error: " + (e?.message ?? String(e)));
  } finally {
    running = false;
  }
}

log.info(`Worker starting. Cron='${CONFIG.schedulerCron}', batch=${CONFIG.schedulerBatch}`);

cron.schedule(CONFIG.schedulerCron, safeTick);
cron.schedule("0 0 * * *", async () => {
  log.info("[worker] daily rollover of posts_today");
  await rolloverDailyCounts();
});

// kick once immediately
safeTick();
