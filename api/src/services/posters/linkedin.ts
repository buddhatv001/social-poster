import axios from "axios";
import { getProxyAgent } from "../proxy.js";
import type { Poster } from "./types.js";

const SHARE_URL = "https://www.linkedin.com/voyager/api/contentcreation/normShares";

export const postLinkedin: Poster = async ({ accountId, credentials, caption }) => {
  const liAt = credentials.liAt || credentials.li_at;
  const jsessionRaw = credentials.jsessionId || credentials.JSESSIONID;
  if (!liAt) {
    return {
      ok: false,
      error: "Missing liAt cookie",
      retriable: false,
      health: "token_expired",
    };
  }
  // jsessionId double-quotes are required in cookie value
  const jsession = jsessionRaw ? `ajax:${jsessionRaw.replace(/"/g, "")}` : "ajax:0000";
  const cookie = `li_at=${liAt}; JSESSIONID="${jsession}"`;
  const csrfToken = jsession; // LinkedIn echoes JSESSIONID as CSRF

  const agent = getProxyAgent(accountId);
  try {
    const res = await axios.post(
      SHARE_URL,
      {
        visibleToConnectionsOnly: false,
        externalAudienceProviders: [],
        commentaryV2: { text: caption, attributes: [] },
        origin: "FEED_DETAIL",
        allowedCommentersScope: "ALL",
        postState: "PUBLISHED",
        media: [],
      },
      {
        headers: {
          cookie,
          "csrf-token": csrfToken,
          "content-type": "application/json; charset=UTF-8",
          accept: "application/vnd.linkedin.normalized+json+2.1",
          "x-restli-protocol-version": "2.0.0",
          "user-agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124.0",
        },
        httpsAgent: agent,
        timeout: 30000,
        validateStatus: () => true,
      },
    );
    if (res.status >= 200 && res.status < 300) {
      const id =
        res.headers["x-restli-id"] ?? res.data?.data?.urn ?? res.data?.urn ?? null;
      return {
        ok: true,
        externalId: id ? String(id) : undefined,
        externalUrl: id
          ? `https://www.linkedin.com/feed/update/${encodeURIComponent(String(id))}`
          : undefined,
      };
    }
    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        error: `LinkedIn ${res.status}: session expired`,
        retriable: false,
        health: "token_expired",
      };
    }
    if (res.status === 429) {
      return {
        ok: false,
        error: "LinkedIn 429 rate limit",
        retriable: true,
        health: "rate_limited",
      };
    }
    return {
      ok: false,
      error: `LinkedIn HTTP ${res.status}: ${JSON.stringify(res.data ?? {}).slice(0, 200)}`,
      retriable: res.status >= 500,
    };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? String(e), retriable: true };
  }
};
