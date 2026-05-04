# Social Poster

A self-hosted, multi-account social media automation platform built to replace [Zernio](https://zernio.com/) for the **MOTY 2026 (Mother of the Year)** campaign and similar large-scale operations. It manages 700+ accounts across Twitter/X, LinkedIn, TikTok, Facebook, YouTube, Instagram, Reddit, and Pinterest with content rotation, warm-up ramping, proxy rotation, scheduling, retries, Telegram alerts, and a REST API for external systems such as OpenClaw AI.

## Highlights

The platform unifies what previously required Zernio plus a standalone Python script. The Node.js API and worker share a Postgres database, expose a fully-typed tRPC API to a React + Tailwind dashboard (dark mode), and run all posting work behind Apify residential proxies with per-account session affinity. Failed posts retry with exponential backoff, account health is tracked across `healthy`, `warming_up`, `rate_limited`, `token_expired`, and `banned` states, and every batch result is reported to a Telegram chat.

## Architecture

| Service | Description | Port |
|---------|-------------|------|
| `postgres` | Primary database (Postgres 16) | 5432 |
| `api` | Node.js Express + tRPC API serving the dashboard and REST endpoints | 8080 |
| `worker` | Node.js scheduler / poster worker (cron, retries, warm-up) | — |
| `tiktok-worker` | Playwright + Chromium worker for TikTok session-based posting | 9001 |
| `web` | React 19 + Vite + Tailwind 4 dashboard served by nginx | 80 |

All five services are wired together by `docker-compose.yml`. The `api` and `worker` share the same codebase under `./api`; the worker simply boots in `WORKER_MODE=true`.

## Quick start (AlmaLinux 8, 4 CPU / 16 GB RAM)

```bash
# Install Docker
sudo dnf install -y dnf-plugins-core
sudo dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
sudo dnf install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
sudo systemctl enable --now docker

# Clone and configure
git clone https://github.com/buddhatv001/social-poster.git
cd social-poster
cp .env.example .env
$EDITOR .env   # fill in TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, APIFY_TOKEN, EXTERNAL_API_KEY, JWT_SECRET, etc.

# Bring everything up
docker compose up -d --build

# Apply the schema
docker compose exec api node dist/migrate.js

# Tail logs
docker compose logs -f api worker
```

The dashboard will be reachable at `http://<vps-ip>/` and the REST API at `http://<vps-ip>/api/`. For TLS, place a reverse proxy (Caddy or nginx + certbot) in front of the `web` container.

## Importing accounts

The Accounts page accepts CSV uploads with a required `username` column. Any extra columns become entries in the credentials JSON. For example, a Twitter import file:

```csv
username,email,authToken,ct0
alice_moty,alice@example.com,abcd…,efgh…
bob_moty,bob@example.com,ijkl…,mnop…
```

For LinkedIn, the expected credential fields are `email` and `password` (or a pre-baked `li_at` cookie via the `liAt` field). For Facebook, supply `pageId` and `pageAccessToken`. For YouTube, supply `channelId` and `accessToken`. For TikTok, supply the `sessionid` cookie. The platform-specific schemas are documented in `docs/credentials.md`.

## External API (OpenClaw AI)

OpenClaw or any external system can dispatch posts via:

```http
POST /api/external/post
X-Api-Key: $EXTERNAL_API_KEY
Content-Type: application/json

{
  "platform": "twitter",
  "message": "MOTY 2026 voting opens today!",
  "accountIds": [12, 34, 56],
  "scheduledAt": "2026-05-04T18:00:00Z"
}
```

Full reference: [`docs/api.md`](docs/api.md).

## Repository layout

```
social-poster/
├── api/                  Node.js + Express + tRPC API and worker (shared code)
├── worker/               Worker entrypoint that reuses the api image
├── tiktok-worker/        Standalone Playwright service for TikTok sessions
├── web/                  React + Vite dashboard
├── docs/                 Documentation (API, credentials, deploy)
├── docker-compose.yml    Production stack
├── .env.example          Required environment variables
└── LICENSE               MIT
```

## License

MIT — see [`LICENSE`](LICENSE).
