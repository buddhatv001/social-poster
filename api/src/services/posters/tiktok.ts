import axios from "axios";
import { CONFIG } from "../../config.js";
import type { Poster } from "./types.js";

export const postTiktok: Poster = async ({ accountId, username, credentials, caption, assetUrls }) => {
  if (!CONFIG.tiktokWorkerUrl) {
    return {
      ok: false,
      error:
        "TIKTOK_WORKER_URL not configured. Start the tiktok-worker service from docker-compose.yml.",
      retriable: false,
    };
  }
  if (!credentials.sessionid) {
    return {
      ok: false,
      error: "Missing sessionid cookie",
      retriable: false,
      health: "token_expired",
    };
  }
  try {
    const res = await axios.post(
      `${CONFIG.tiktokWorkerUrl}/post`,
      {
        accountId,
        username,
        sessionid: credentials.sessionid,
        ttwid: credentials.ttwid,
        msToken: credentials.msToken,
        caption,
        videoUrl: assetUrls[0],
      },
      { timeout: 600000, validateStatus: () => true },
    );
    if (res.status >= 200 && res.status < 300 && res.data?.ok) {
      return {
        ok: true,
        externalId: res.data?.itemId,
        externalUrl: res.data?.url,
      };
    }
    const health = res.data?.health as
      | "rate_limited"
      | "token_expired"
      | "banned"
      | undefined;
    return {
      ok: false,
      error: res.data?.error ?? `tiktok-worker ${res.status}`,
      retriable: Boolean(res.data?.retriable),
      health,
    };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? String(e), retriable: true };
  }
};
