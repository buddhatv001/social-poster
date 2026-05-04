# Per-platform credentials

Each account row carries a JSON `credentials` blob. The shape required by each poster is documented below. Fields not listed are ignored.

## Twitter / X

```json
{ "authToken": "<auth_token cookie>", "ct0": "<ct0 cookie>" }
```

To extract: log into x.com, open DevTools → Application → Cookies → `x.com`, copy `auth_token` and `ct0`.

## LinkedIn

```json
{ "liAt": "<li_at cookie>", "jsessionId": "<JSESSIONID cookie value, no quotes>" }
```

`jsessionId` is optional but recommended; if omitted, a placeholder CSRF token is used and posts may be rejected.

## TikTok

```json
{ "sessionid": "<sessionid cookie>", "ttwid": "<ttwid cookie>", "msToken": "<msToken cookie>" }
```

TikTok posts are forwarded to the `tiktok-worker` service, which uses Playwright to drive the Studio upload page. The `videoUrl` for the asset must be reachable from inside the worker container.

## Facebook (Pages)

```json
{ "pageId": "<numeric id>", "pageAccessToken": "<long-lived page token>" }
```

## YouTube

Comment-on-video mode (used in MOTY 2026 to drive engagement to a target video):

```json
{ "accessToken": "<OAuth bearer>", "targetVideoId": "<video id>" }
```

Video upload mode (attach a video asset, caption is used as title/description):

```json
{ "accessToken": "<OAuth bearer>" }
```

Tokens must be refreshed externally; the platform does not run the OAuth refresh dance for YouTube. When tokens expire the account health flips to `token_expired` and the failure is logged.

## Instagram (Graph API)

```json
{ "igUserId": "<numeric id>", "accessToken": "<page token with instagram_content_publish>" }
```

Requires at least one image asset URL.

## Reddit

Script-app OAuth:

```json
{
  "username": "redditor",
  "password": "secret",
  "clientId": "abc",
  "clientSecret": "xyz",
  "subreddit": "MOTY2026",
  "title": "Optional override post title"
}
```

## Pinterest

```json
{ "accessToken": "<bearer>", "boardId": "<board id>", "link": "https://moty2026.example.com" }
```

Requires at least one image asset URL.
