import { Router } from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import { q, q1 } from "../db/index.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 200 * 1024 * 1024 } });

export const contentRouter = Router();

const UPLOAD_DIR = "/app/uploads";

contentRouter.get("/", async (req, res) => {
  const campaignId = req.query.campaignId ? Number(req.query.campaignId) : null;
  const where = campaignId ? "WHERE campaign_id=$1" : "";
  const params = campaignId ? [campaignId] : [];
  const rows = await q(
    `SELECT * FROM content_assets ${where} ORDER BY created_at DESC`,
    params,
  );
  res.json(rows);
});

contentRouter.post("/", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "missing file" });
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const ext = path.extname(req.file.originalname) || "";
  const key = `${crypto.randomBytes(8).toString("hex")}${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, key), req.file.buffer);
  const url = `/uploads/${key}`;
  const kind = req.file.mimetype.startsWith("video/")
    ? "video"
    : req.file.mimetype.startsWith("image/")
      ? "image"
      : "other";
  const campaignId = req.body.campaignId ? Number(req.body.campaignId) : null;
  const row = await q1(
    `INSERT INTO content_assets (campaign_id, filename, mime_type, kind, size_bytes, storage_key, url)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [
      campaignId,
      req.file.originalname,
      req.file.mimetype,
      kind,
      req.file.buffer.length,
      key,
      url,
    ],
  );
  res.json(row);
});

contentRouter.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const r = await q1<any>(`SELECT storage_key FROM content_assets WHERE id=$1`, [id]);
  if (r?.storage_key) {
    try {
      await fs.unlink(path.join(UPLOAD_DIR, r.storage_key));
    } catch {}
  }
  await q(`DELETE FROM content_assets WHERE id=$1`, [id]);
  res.json({ ok: true });
});
