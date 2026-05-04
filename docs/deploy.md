# Deploying Social Poster on AlmaLinux 8 (4 CPU / 16 GB RAM)

This guide walks through bringing the platform up on a clean AlmaLinux 8 VPS. Total time: about 10 minutes.

## 1. System packages

```bash
sudo dnf install -y dnf-plugins-core git
sudo dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
sudo dnf install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
sudo systemctl enable --now docker
sudo usermod -aG docker $USER
# log out + back in to pick up the new group
```

## 2. Clone & configure

```bash
git clone https://github.com/buddhatv001/social-poster.git
cd social-poster
cp env.example.txt .env
$EDITOR .env
```

Required variables:

| Variable | Purpose |
|----------|---------|
| `POSTGRES_PASSWORD` | Postgres credential (also referenced by `DATABASE_URL`) |
| `JWT_SECRET` | Long random string used to sign session cookies |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Initial dashboard login |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Notification target |
| `APIFY_TOKEN` | Residential proxy auth |
| `EXTERNAL_API_KEY` | Long random string used by OpenClaw AI |
| `PUBLIC_ORIGIN` | Public URL of the site (`https://social.moty2026.com` etc.) |

## 3. Bring it up

```bash
docker compose up -d --build
docker compose exec api node dist/migrate.js
```

The migration creates the schema and seeds the initial admin account from `ADMIN_USERNAME` / `ADMIN_PASSWORD`. Visit `http://<vps-ip>/` and sign in.

## 4. Front it with TLS

We recommend Caddy in front of the `web` container (nginx is already inside, so we expose port 80). Sample Caddyfile on the host:

```
social.moty2026.com {
  reverse_proxy localhost:80
}
```

Or use nginx + certbot:

```bash
sudo dnf install -y nginx certbot python3-certbot-nginx
# write /etc/nginx/conf.d/social.conf with proxy_pass http://127.0.0.1:80;
sudo certbot --nginx -d social.moty2026.com
```

## 5. Day-to-day operations

| Task | Command |
|------|---------|
| Tail API logs | `docker compose logs -f api` |
| Tail worker logs | `docker compose logs -f worker` |
| Restart everything | `docker compose restart` |
| Pull latest code | `git pull && docker compose up -d --build` |
| Database shell | `docker compose exec postgres psql -U $POSTGRES_USER -d $POSTGRES_DB` |
| Run scheduler tick now | `curl -X POST -b "sp_session=…" http://localhost/api/settings/tick-now` (or click the Settings page) |

## 6. Backups

The Postgres data lives in the `pgdata` named volume. To dump nightly:

```bash
docker compose exec -T postgres pg_dump -U $POSTGRES_USER $POSTGRES_DB | gzip > /var/backups/social-poster-$(date +%F).sql.gz
```

Add it to `cron`:

```cron
30 2 * * * cd /opt/social-poster && docker compose exec -T postgres pg_dump -U $POSTGRES_USER $POSTGRES_DB | gzip > /var/backups/social-poster-$(date +\%F).sql.gz
```

Uploaded media lives in the `uploads` named volume. Snapshot it the same way (`docker run --rm -v social-poster_uploads:/data -v $PWD:/dest alpine tar czf /dest/uploads-$(date +%F).tgz /data`).

## 7. Scaling tips

- The `worker` service is the only thing that posts. Set `SCHEDULER_BATCH` higher (50–100) and lower `DEFAULT_MIN_DELAY_SEC`/`DEFAULT_MAX_DELAY_SEC` to push more throughput on each tick. With 700+ accounts, multiple worker replicas can run safely because `claimDuePosts` uses `FOR UPDATE SKIP LOCKED`.
- The `tiktok-worker` is CPU-heavy (Chromium). If you push large TikTok volume, give it its own VPS and point `TIKTOK_WORKER_URL` at the remote address.
- Postgres does not need much memory at this scale — 2 GB shared is plenty for the entire stack on a 16 GB box.
