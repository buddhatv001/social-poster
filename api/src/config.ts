import "dotenv/config";

function required(name: string): string {
  const v = process.env[name];
  if (!v || v.trim() === "") {
    throw new Error(`Missing required env: ${name}`);
  }
  return v;
}
function optional(name: string, fallback = ""): string {
  return process.env[name] ?? fallback;
}
function intEnv(name: string, fallback: number): number {
  const v = process.env[name];
  if (!v) return fallback;
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
}

export const CONFIG = {
  nodeEnv: optional("NODE_ENV", "development"),
  port: intEnv("PORT", 8080),
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  adminUsername: optional("ADMIN_USERNAME", "admin"),
  adminPassword: optional("ADMIN_PASSWORD", "admin"),
  publicOrigin: optional("PUBLIC_ORIGIN", "http://localhost"),
  telegramBotToken: optional("TELEGRAM_BOT_TOKEN"),
  telegramChatId: optional("TELEGRAM_CHAT_ID"),
  apifyToken: optional("APIFY_TOKEN"),
  apifyProxyGroup: optional("APIFY_PROXY_GROUP", "RESIDENTIAL"),
  apifyProxyCountry: optional("APIFY_PROXY_COUNTRY", "US"),
  externalApiKey: optional("EXTERNAL_API_KEY"),
  tiktokWorkerUrl: optional("TIKTOK_WORKER_URL"),
  defaultMinDelaySec: intEnv("DEFAULT_MIN_DELAY_SEC", 45),
  defaultMaxDelaySec: intEnv("DEFAULT_MAX_DELAY_SEC", 180),
  schedulerBatch: intEnv("SCHEDULER_BATCH", 20),
  schedulerCron: optional("SCHEDULER_CRON", "*/1 * * * *"),
  workerMode: optional("WORKER_MODE", "false") === "true",
  logLevel: optional("LOG_LEVEL", "info"),
};
