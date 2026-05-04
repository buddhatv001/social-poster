import axios from "axios";
import type { Poster } from "./types.js";

/** Reddit — uses script-app OAuth (username, password, clientId, clientSecret). */
export const postReddit: Poster = async ({ credentials, caption }) => {
  const { username, password, clientId, clientSecret, subreddit, title } = credentials;
  if (!username || !password || !clientId || !clientSecret || !subreddit) {
    return {
      ok: false,
      error: "Missing reddit credentials (username, password, clientId, clientSecret, subreddit)",
      retriable: false,
      health: "token_expired",
    };
  }
  try {
    const tokenRes = await axios.post(
      "https://www.reddit.com/api/v1/access_token",
      new URLSearchParams({ grant_type: "password", username, password }).toString(),
      {
        auth: { username: clientId, password: clientSecret },
        headers: {
          "User-Agent": `social-poster/1.0 by ${username}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        timeout: 20000,
        validateStatus: () => true,
      },
    );
    const accessToken = tokenRes.data?.access_token;
    if (!accessToken) {
      return {
        ok: false,
        error: "Reddit OAuth failed",
        retriable: false,
        health: "token_expired",
      };
    }
    const submit = await axios.post(
      "https://oauth.reddit.com/api/submit",
      new URLSearchParams({
        kind: "self",
        sr: subreddit,
        title: title ?? caption.slice(0, 290),
        text: caption,
        api_type: "json",
      }).toString(),
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "User-Agent": `social-poster/1.0 by ${username}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        timeout: 30000,
        validateStatus: () => true,
      },
    );
    if (submit.status === 200 && submit.data?.json?.errors?.length === 0) {
      return {
        ok: true,
        externalUrl: submit.data?.json?.data?.url,
        externalId: submit.data?.json?.data?.id,
      };
    }
    const errors = JSON.stringify(submit.data?.json?.errors ?? []);
    if (/RATELIMIT/i.test(errors)) {
      return { ok: false, error: errors, retriable: true, health: "rate_limited" };
    }
    if (/BANNED|FORBIDDEN/i.test(errors)) {
      return { ok: false, error: errors, retriable: false, health: "banned" };
    }
    return {
      ok: false,
      error: `Reddit submit failed: ${errors}`,
      retriable: false,
    };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? String(e), retriable: true };
  }
};

/** Instagram via Graph API — requires igUserId and accessToken. */
export const postInstagram: Poster = async ({ credentials, caption, assetUrls }) => {
  const { igUserId, accessToken } = credentials;
  if (!igUserId || !accessToken || assetUrls.length === 0) {
    return {
      ok: false,
      error: "Instagram requires igUserId, accessToken, and at least one image URL",
      retriable: false,
      health: !igUserId || !accessToken ? "token_expired" : undefined,
    };
  }
  try {
    const create = await axios.post(
      `https://graph.facebook.com/v19.0/${igUserId}/media`,
      {
        image_url: assetUrls[0],
        caption,
        access_token: accessToken,
      },
      { timeout: 30000, validateStatus: () => true },
    );
    const containerId = create.data?.id;
    if (!containerId) {
      return {
        ok: false,
        error: `Instagram media create failed: ${JSON.stringify(create.data ?? {}).slice(0, 200)}`,
        retriable: false,
      };
    }
    const publish = await axios.post(
      `https://graph.facebook.com/v19.0/${igUserId}/media_publish`,
      { creation_id: containerId, access_token: accessToken },
      { timeout: 30000, validateStatus: () => true },
    );
    if (publish.status === 200 && publish.data?.id) {
      return { ok: true, externalId: publish.data.id };
    }
    return {
      ok: false,
      error: `Instagram publish ${publish.status}: ${JSON.stringify(publish.data ?? {}).slice(0, 200)}`,
      retriable: publish.status >= 500,
    };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? String(e), retriable: true };
  }
};

/** Pinterest — requires accessToken and boardId. */
export const postPinterest: Poster = async ({ credentials, caption, assetUrls }) => {
  const { accessToken, boardId, link } = credentials;
  if (!accessToken || !boardId || assetUrls.length === 0) {
    return {
      ok: false,
      error: "Pinterest requires accessToken, boardId, and at least one image URL",
      retriable: false,
      health: !accessToken ? "token_expired" : undefined,
    };
  }
  try {
    const res = await axios.post(
      "https://api.pinterest.com/v5/pins",
      {
        board_id: boardId,
        description: caption,
        link,
        media_source: { source_type: "image_url", url: assetUrls[0] },
      },
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: 30000,
        validateStatus: () => true,
      },
    );
    if (res.status >= 200 && res.status < 300) {
      return { ok: true, externalId: res.data?.id };
    }
    if (res.status === 401) {
      return {
        ok: false,
        error: "Pinterest 401 token expired",
        retriable: false,
        health: "token_expired",
      };
    }
    if (res.status === 429) {
      return {
        ok: false,
        error: "Pinterest 429 rate limit",
        retriable: true,
        health: "rate_limited",
      };
    }
    return {
      ok: false,
      error: `Pinterest ${res.status}`,
      retriable: res.status >= 500,
    };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? String(e), retriable: true };
  }
};
