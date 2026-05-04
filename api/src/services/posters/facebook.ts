import axios from "axios";
import type { Poster } from "./types.js";

export const postFacebook: Poster = async ({ credentials, caption, assetUrls }) => {
  const pageId = credentials.pageId;
  const token = credentials.pageAccessToken || credentials.accessToken;
  if (!pageId || !token) {
    return {
      ok: false,
      error: "Missing pageId or pageAccessToken",
      retriable: false,
      health: "token_expired",
    };
  }
  try {
    let res;
    if (assetUrls.length > 0) {
      res = await axios.post(
        `https://graph.facebook.com/v19.0/${pageId}/photos`,
        { url: assetUrls[0], caption, access_token: token },
        { timeout: 30000, validateStatus: () => true },
      );
    } else {
      res = await axios.post(
        `https://graph.facebook.com/v19.0/${pageId}/feed`,
        { message: caption, access_token: token },
        { timeout: 30000, validateStatus: () => true },
      );
    }
    if (res.status >= 200 && res.status < 300) {
      const id = res.data?.id ?? res.data?.post_id ?? null;
      return {
        ok: true,
        externalId: id,
        externalUrl: id ? `https://facebook.com/${id}` : undefined,
      };
    }
    const err = res.data?.error;
    const code = err?.code;
    if (code === 190) {
      return {
        ok: false,
        error: "Facebook OAuth token expired",
        retriable: false,
        health: "token_expired",
      };
    }
    if (code === 4 || code === 17 || code === 32) {
      return {
        ok: false,
        error: `Facebook rate limit (code ${code})`,
        retriable: true,
        health: "rate_limited",
      };
    }
    if (code === 200 || code === 10) {
      return {
        ok: false,
        error: `Facebook permission/banned (code ${code})`,
        retriable: false,
        health: "banned",
      };
    }
    return {
      ok: false,
      error: `Facebook ${res.status}: ${err?.message ?? "unknown"}`,
      retriable: res.status >= 500,
    };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? String(e), retriable: true };
  }
};
