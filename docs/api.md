# Social Poster — REST API reference

All endpoints are served under the `/api` prefix. Internal endpoints (everything except `/api/auth/*` and `/api/external/*`) require the session cookie set by `POST /api/auth/login`. External endpoints under `/api/external/*` require the `X-Api-Key` header set to the value of `EXTERNAL_API_KEY`.

## Authentication

```http
POST /api/auth/login
Content-Type: application/json
{ "username": "admin", "password": "…" }
```

Returns `{ ok, user }` and sets the `sp_session` cookie. Use `POST /api/auth/logout` to invalidate.

## Accounts

| Verb | Path | Body |
|------|------|------|
| GET | `/api/accounts` | query: `platform`, `search`, `limit` |
| POST | `/api/accounts` | `{ platform, username, email?, displayName?, credentials, enabled? }` |
| PATCH | `/api/accounts/:id` | partial fields (camelCase) |
| DELETE | `/api/accounts/:id` | — |
| POST | `/api/accounts/import` | `{ platform, rows: [{ username, email, credentials }] }` |

Account `credentials` is a JSON object whose shape is platform-specific. See [`credentials.md`](./credentials.md).

## Campaigns

| Verb | Path | Body |
|------|------|------|
| GET | `/api/campaigns` | — |
| GET | `/api/campaigns/:id` | returns `{ campaign, accounts, captions }` |
| POST | `/api/campaigns` | `{ name, description?, rampSchedule?, placeholders?, minDelaySec?, maxDelaySec? }` |
| PATCH | `/api/campaigns/:id` | partial fields |
| DELETE | `/api/campaigns/:id` | — |
| POST | `/api/campaigns/:id/accounts` | `{ accountIds: number[] }` (full replace) |
| POST | `/api/campaigns/:id/captions` | `{ platform, text }` |
| DELETE | `/api/campaigns/captions/:capId` | — |
| POST | `/api/campaigns/:id/plan-day` | `{ date?, dryRun? }` — generates one day of scheduled posts according to per-account warm-up |

## Content

| Verb | Path | Notes |
|------|------|-------|
| GET | `/api/content?campaignId=` | list assets |
| POST | `/api/content` | `multipart/form-data` with `file` (and optional `campaignId`) |
| DELETE | `/api/content/:id` | — |

## Schedules

| Verb | Path | Notes |
|------|------|-------|
| GET | `/api/schedules` | filters: `status`, `platform`, `accountId`, `fromDate`, `toDate`, `limit` |
| POST | `/api/schedules` | `{ campaignId?, accountId, platform, caption, assetIds?, scheduledAt, source? }` |
| POST | `/api/schedules/:id/cancel` | only if pending/failed |
| POST | `/api/schedules/:id/retry` | reset to pending immediately |

## Insights

| Verb | Path | Notes |
|------|------|-------|
| GET | `/api/insights/dashboard` | aggregate counters |
| GET | `/api/insights/platform-stats` | `?days=7` per-platform counts by status |
| GET | `/api/insights/logs` | filters: `platform`, `level`, `limit` |

## Settings

| Verb | Path | Notes |
|------|------|-------|
| POST | `/api/settings/test-telegram` | sends a test Telegram message |
| POST | `/api/settings/tick-now` | runs one scheduler tick synchronously |
| GET / PUT | `/api/settings` / `/api/settings/:key` | key-value JSON store |

## External API (OpenClaw AI)

All endpoints under `/api/external/*` require `X-Api-Key: $EXTERNAL_API_KEY`.

```http
GET /api/external/health
GET /api/external/accounts?platform=twitter
POST /api/external/post
{
  "platform": "twitter",
  "message": "MOTY 2026 voting opens today!",
  "accountIds": [12, 34, 56],
  "scheduledAt": "2026-05-04T18:00:00Z",
  "assetIds": []
}
```

Response: `{ scheduledAt, count, ids }`. Posts are added to the queue and processed by the worker; outcomes are visible on the Logs and Calendar pages and broadcast to Telegram.
