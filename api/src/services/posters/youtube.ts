import axios from "axios";
import type { Poster } from "./types.js";

/**
 * YouTube text-only "community" posts are not exposed via the public Data API
 * for all channels, so this implementation supports two modes:
 *
 *   1. Video upload: requires `accessToken` and an asset URL pointing at a
 *      video file. Uses resumable upload via Data API v3.
 *   2. Comment-on-video: requires `accessToken` and `targetVideoId` in
 *      credentials. Posts the caption as a top-level comment.
 *
 * Pure community posts can be enqueued via the TikTok-style worker if needed.
 */
export const postYoutube: Poster = async ({ credentials, caption, assetUrls }) => {
  const accessToken = credentials.accessToken;
  if (!accessToken) {
    return {
      ok: false,
      error: "Missing accessToken",
      retriable: false,
      health: "token_expired",
    };
  }

  // Mode: comment on a target video
  if (credentials.targetVideoId) {
    try {
      const res = await axios.post(
        "https://www.googleapis.com/youtube/v3/commentThreads?part=snippet",
        {
          snippet: {
            videoId: credentials.targetVideoId,
            topLevelComment: { snippet: { textOriginal: caption } },
          },
        },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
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
          error: "YouTube 401 token expired",
          retriable: false,
          health: "token_expired",
        };
      }
      if (res.status === 403) {
        const reason = res.data?.error?.errors?.[0]?.reason ?? "forbidden";
        return {
          ok: false,
          error: `YouTube 403 ${reason}`,
          retriable: false,
          health:
            /quota/i.test(reason) ? "rate_limited" : "banned",
        };
      }
      return {
        ok: false,
        error: `YouTube ${res.status}: ${JSON.stringify(res.data ?? {}).slice(0, 200)}`,
        retriable: res.status >= 500,
      };
    } catch (e: any) {
      return { ok: false, error: e?.message ?? String(e), retriable: true };
    }
  }

  // Mode: video upload
  if (assetUrls.length === 0) {
    return {
      ok: false,
      error:
        "YouTube requires either credentials.targetVideoId for comment mode, or an attached video asset for upload mode.",
      retriable: false,
    };
  }

  try {
    const fileRes = await axios.get(assetUrls[0], {
      responseType: "arraybuffer",
      timeout: 60000,
    });
    const buf = Buffer.from(fileRes.data);
    const meta = {
      snippet: { title: caption.slice(0, 95), description: caption },
      status: { privacyStatus: "public" },
    };
    const init = await axios.post(
      "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
      meta,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          "X-Upload-Content-Type": "video/*",
          "X-Upload-Content-Length": String(buf.length),
        },
        timeout: 30000,
        validateStatus: () => true,
      },
    );
    if (init.status !== 200) {
      return {
        ok: false,
        error: `YouTube init ${init.status}`,
        retriable: init.status >= 500,
        health: init.status === 401 ? "token_expired" : undefined,
      };
    }
    const uploadUrl = init.headers["location"];
    if (!uploadUrl) {
      return { ok: false, error: "YouTube missing upload URL", retriable: true };
    }
    const up = await axios.put(uploadUrl, buf, {
      headers: { "Content-Type": "video/*" },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      timeout: 600000,
      validateStatus: () => true,
    });
    if (up.status >= 200 && up.status < 300) {
      const id = up.data?.id;
      return {
        ok: true,
        externalId: id,
        externalUrl: id ? `https://youtu.be/${id}` : undefined,
      };
    }
    return {
      ok: false,
      error: `YouTube upload ${up.status}`,
      retriable: up.status >= 500,
    };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? String(e), retriable: true };
  }
};
