import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "node:path";
import { CONFIG } from "./config.js";
import { log } from "./log.js";
import { attachUser, requireAuth, requireExternalKey } from "./auth.js";
import { authRouter } from "./routes/auth.js";
import { accountsRouter } from "./routes/accounts.js";
import { campaignsRouter } from "./routes/campaigns.js";
import { contentRouter } from "./routes/content.js";
import { schedulesRouter } from "./routes/schedules.js";
import { insightsRouter, settingsRouter } from "./routes/insights.js";
import { externalRouter } from "./routes/external.js";

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());
app.use(attachUser);

app.get("/api/health", (_req, res) => res.json({ ok: true, ts: Date.now() }));
app.use("/api/auth", authRouter);

// External API (api key) — must come BEFORE protected mount
app.use("/api/external", requireExternalKey, externalRouter);

// Protected (cookie session)
app.use("/api/accounts", requireAuth, accountsRouter);
app.use("/api/campaigns", requireAuth, campaignsRouter);
app.use("/api/content", requireAuth, contentRouter);
app.use("/api/schedules", requireAuth, schedulesRouter);
app.use("/api/insights", requireAuth, insightsRouter);
app.use("/api/settings", requireAuth, settingsRouter);

// Serve uploaded assets
app.use("/uploads", express.static(path.resolve("/app/uploads")));

app.listen(CONFIG.port, () => {
  log.info(`API listening on :${CONFIG.port}`);
});
