import { CONFIG } from "./config.js";

const levels = { debug: 10, info: 20, warn: 30, error: 40 } as const;
type Level = keyof typeof levels;
const min = levels[(CONFIG.logLevel as Level) ?? "info"] ?? 20;

function emit(level: Level, msg: string, extra?: any) {
  if (levels[level] < min) return;
  const ts = new Date().toISOString();
  const line = `[${ts}] [${level.toUpperCase()}] ${msg}` + (extra ? " " + JSON.stringify(extra) : "");
  if (level === "error") console.error(line);
  else console.log(line);
}

export const log = {
  debug: (m: string, e?: any) => emit("debug", m, e),
  info: (m: string, e?: any) => emit("info", m, e),
  warn: (m: string, e?: any) => emit("warn", m, e),
  error: (m: string, e?: any) => emit("error", m, e),
};
