import axios from "axios";
import { getProxyAgent } from "../proxy.js";
import type { Poster } from "./types.js";

const CREATE_TWEET_URL =
  "https://twitter.com/i/api/graphql/SoVnbfCycZ7fERGCwpZkYA/CreateTweet";

const BEARER =
  "AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3DbjLTmPiiH2bCgCfCqYkT2kr7q3fYY9o6m6mPQbJgK6c";

export const postTwitter: Poster = async ({ accountId, credentials, caption }) => {
  const authToken = credentials.authToken || credentials.auth_token;
  const ct0 = credentials.ct0;
  if (!authToken || !ct0) {
    return {
      ok: false,
      error: "Missing authToken or ct0 cookies",
      retriable: false,
      health: "token_expired",
    };
  }

  const cookie = `auth_token=${authToken}; ct0=${ct0}`;
  const agent = getProxyAgent(accountId);

  try {
    const res = await axios.post(
      CREATE_TWEET_URL,
      {
        variables: {
          tweet_text: caption,
          dark_request: false,
          media: { media_entities: [], possibly_sensitive: false },
          semantic_annotation_ids: [],
        },
        features: {
          tweetypie_unmention_optimization_enabled: true,
          responsive_web_edit_tweet_api_enabled: true,
          graphql_is_translatable_rweb_tweet_is_translatable_enabled: true,
          view_counts_everywhere_api_enabled: true,
          longform_notetweets_consumption_enabled: true,
          responsive_web_twitter_article_tweet_consumption_enabled: false,
          tweet_awards_web_tipping_enabled: false,
          longform_notetweets_rich_text_read_enabled: true,
          longform_notetweets_inline_media_enabled: true,
          responsive_web_graphql_exclude_directive_enabled: true,
          verified_phone_label_enabled: false,
          freedom_of_speech_not_reach_fetch_enabled: true,
          standardized_nudges_misinfo: true,
          tweet_with_visibility_results_prefer_gql_limited_actions_policy_enabled: true,
          responsive_web_graphql_skip_user_profile_image_extensions_enabled: false,
          responsive_web_graphql_timeline_navigation_enabled: true,
          responsive_web_enhance_cards_enabled: false,
        },
        queryId: "SoVnbfCycZ7fERGCwpZkYA",
      },
      {
        headers: {
          authorization: `Bearer ${BEARER}`,
          "x-csrf-token": ct0,
          "content-type": "application/json",
          cookie,
          "user-agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
          "x-twitter-active-user": "yes",
          "x-twitter-auth-type": "OAuth2Session",
          "x-twitter-client-language": "en",
        },
        httpsAgent: agent,
        timeout: 30000,
        validateStatus: () => true,
      },
    );

    if (res.status === 200) {
      const id =
        res.data?.data?.create_tweet?.tweet_results?.result?.rest_id ?? null;
      return {
        ok: true,
        externalId: id,
        externalUrl: id ? `https://twitter.com/i/web/status/${id}` : undefined,
      };
    }
    if (res.status === 401 || res.status === 403) {
      const body = JSON.stringify(res.data ?? {}).slice(0, 200);
      const banned =
        /suspended|locked|account is temporarily limited/i.test(body);
      return {
        ok: false,
        error: `Twitter ${res.status}: ${body}`,
        retriable: false,
        health: banned ? "banned" : "token_expired",
      };
    }
    if (res.status === 429) {
      return {
        ok: false,
        error: "Twitter 429 rate limit",
        retriable: true,
        health: "rate_limited",
      };
    }
    return {
      ok: false,
      error: `Twitter HTTP ${res.status}: ${JSON.stringify(res.data ?? {}).slice(0, 200)}`,
      retriable: res.status >= 500,
    };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? String(e), retriable: true };
  }
};
