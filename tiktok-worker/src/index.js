import express from "express";
import { chromium } from "playwright";

const app = express();
app.use(express.json({ limit: "10mb" }));

const PORT = parseInt(process.env.PORT ?? "9001", 10);

app.get("/health", (_req, res) => res.json({ ok: true }));

/**
 * Posts a video to TikTok using the supplied session cookies.
 *
 * Body: { sessionid, ttwid?, msToken?, caption, videoUrl, accountId, username }
 *
 * Returns: { ok: true, itemId, url } | { ok: false, error, retriable, health? }
 */
app.post("/post", async (req, res) => {
  const { sessionid, ttwid, msToken, caption, videoUrl, accountId } = req.body ?? {};
  if (!sessionid || !videoUrl) {
    return res.status(400).json({
      ok: false,
      error: "sessionid and videoUrl are required",
      retriable: false,
      health: "token_expired",
    });
  }

  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-blink-features=AutomationControlled"],
    });
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      userAgent:
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    });
    const cookies = [
      { name: "sessionid", value: sessionid, domain: ".tiktok.com", path: "/", httpOnly: true, secure: true },
    ];
    if (ttwid) cookies.push({ name: "ttwid", value: ttwid, domain: ".tiktok.com", path: "/", secure: true });
    if (msToken) cookies.push({ name: "msToken", value: msToken, domain: ".tiktok.com", path: "/", secure: true });
    await ctx.addCookies(cookies);

    const page = await ctx.newPage();
    await page.goto("https://www.tiktok.com/upload?lang=en", { waitUntil: "domcontentloaded", timeout: 60000 });

    // Detect login expiry
    if (page.url().includes("/login")) {
      await browser.close();
      return res.json({
        ok: false,
        error: "TikTok session expired (redirected to login)",
        retriable: false,
        health: "token_expired",
      });
    }

    const fileInput = await page.waitForSelector('input[type="file"]', { timeout: 30000 });
    const buf = Buffer.from(await (await fetch(videoUrl)).arrayBuffer());
    await fileInput.setInputFiles({ name: `video-${accountId}.mp4`, mimeType: "video/mp4", buffer: buf });

    const captionField = await page.waitForSelector('div[contenteditable="true"], textarea', { timeout: 60000 });
    await captionField.click();
    await page.keyboard.type(caption, { delay: 8 });

    const postBtn = await page.waitForSelector('button:has-text("Post"), button:has-text("Publish")', {
      timeout: 60000,
    });
    await postBtn.click();
    await page.waitForLoadState("networkidle", { timeout: 90000 });

    await browser.close();
    return res.json({ ok: true });
  } catch (e) {
    if (browser) try { await browser.close(); } catch {}
    return res.json({
      ok: false,
      error: e?.message ?? String(e),
      retriable: true,
    });
  }
});

app.listen(PORT, () => {
  console.log(`tiktok-worker listening on :${PORT}`);
});
