---
title: Self-Hosting
description: Deploy Storno.ro on your own infrastructure using Docker.
---

# Self-Hosting

Storno.ro can be deployed on your own servers using Docker. Self-hosted instances connect to the Storno.ro SaaS for license validation and plan management, while all your data stays on your infrastructure.

## Prerequisites

- Docker and Docker Compose installed
- Optional: a license key from [app.storno.ro/settings/license-keys](https://app.storno.ro/settings/license-keys), available on the Business plan. Without one the instance runs as the Community edition with the Starter plan limits
- A domain name with SSL (recommended for production)

## Quick Start

### 1. Download the deployment files

```bash
mkdir storno && cd storno
curl -O https://raw.githubusercontent.com/stornoro/storno/main/deploy/docker-compose.yml
curl -O https://raw.githubusercontent.com/stornoro/storno/main/deploy/.env.example
curl -O https://raw.githubusercontent.com/stornoro/storno/main/deploy/centrifugo.json
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and fill in the required values:

```bash
# Generate secrets (run each one separately)
openssl rand -hex 32  # → APP_SECRET
openssl rand -hex 32  # → JWT_PASSPHRASE
openssl rand -hex 32  # → CENTRIFUGO_API_KEY
openssl rand -hex 32  # → CENTRIFUGO_TOKEN_HMAC_SECRET

# Set your database password
MYSQL_ROOT_PASSWORD=your-strong-password
MYSQL_PASSWORD=your-strong-password

# Paste your license key
LICENSE_KEY=your-license-key-here
```

### 3. Start the services

```bash
docker compose --profile local-db up -d
```

This starts five containers:

| Service | Description | Default Port |
|---------|-------------|-------------|
| `backend` | PHP API server (Symfony + Nginx) | 8900 |
| `frontend` | Nuxt SSR web application | 8901 |
| `db` | MySQL 8.0 database | 3306 |
| `redis` | Redis 7 (cache, queues, locks) | 6379 |
| `centrifugo` | WebSocket server for real-time updates | 8445 |

### 4. Initialize the database

On first startup, create the database schema and mark all migrations as applied:

```bash
docker compose exec backend php bin/console doctrine:schema:create
docker compose exec backend php bin/console doctrine:migrations:sync-metadata-storage
docker compose exec backend php bin/console doctrine:migrations:version --add --all --no-interaction
```

### 5. Create the first user

```bash
docker compose exec backend php bin/console app:user:create \
  --email=admin@yourdomain.com \
  --password=your-password \
  --super-admin
```

`--super-admin` gives the user the platform admin area at `/admin` (organizations, users, revenue, logs). `--admin` alone opens nothing. See [Locked out of the admin area](#locked-out-of-the-admin-area) to give the role to an existing account.

JWT keys are generated automatically on first startup — no manual step needed.

### 6. Access the application

Open `http://localhost:8901` in your browser (or your configured domain) and log in with the user from step 5.

The sign-up page does not work on a fresh install. It needs `TURNSTILE_SECRET_KEY` (without it the captcha check fails) and a working `MAILER_DSN` (new accounts confirm their email before they can log in). A self-hosted instance holds one organization: once it exists, sign-up refuses new organizations, so add people with an invitation from the app.

---

## Environment Variables

### Required

| Variable | Description | Example |
|----------|-------------|---------|
| `APP_SECRET` | Symfony application secret | `openssl rand -hex 32` |
| `JWT_PASSPHRASE` | JWT key passphrase | `openssl rand -hex 32` |
| `MYSQL_ROOT_PASSWORD` | MySQL root password | — |
| `MYSQL_PASSWORD` | MySQL user password | — |
| `CENTRIFUGO_API_KEY` | Centrifugo internal API key | `openssl rand -hex 32` |
| `CENTRIFUGO_TOKEN_HMAC_SECRET` | Centrifugo HMAC secret | `openssl rand -hex 32` |
| `LICENSE_KEY` | Your Storno.ro license key | Get from SaaS dashboard |

### Optional

| Variable | Default | Description |
|----------|---------|-------------|
| `BACKEND_PORT` | `8900` | Backend API port |
| `FRONTEND_PORT` | `8901` | Frontend web port |
| `CENTRIFUGO_PORT` | `8445` | WebSocket port |
| `MYSQL_PORT` | `3306` | MySQL port |
| `MYSQL_DATABASE` | `storno` | Database name |
| `MYSQL_USER` | `storno` | Database user |
| `FRONTEND_URL` | `http://localhost:8901` | Public URL for the frontend |
| `PUBLIC_API_BASE` | `/api` | How the browser reaches the API |
| `CORS_ALLOW_ORIGIN` | `localhost` pattern | CORS allowed origins regex |
| `MAILER_DSN` | `null://null` | SMTP/SES transport DSN |
| `MAIL_FROM` | `noreply@storno.ro` | Sender email address |
| `GOOGLE_CLIENT_ID` | — | Google OAuth client ID (optional). Mapped to both backend and frontend containers. |
| `GOOGLE_CLIENT_SECRET` | — | Google OAuth client secret (optional). Mapped to the backend container. |
| `AWS_S3_BUCKET` | — | S3 bucket name (local disk used if AWS credentials are not set) |
| `AWS_DEFAULT_REGION` | `us-east-1` | AWS region |
| `AWS_ACCESS_KEY_ID` | — | AWS access key (set to enable S3 storage) |
| `AWS_SECRET_ACCESS_KEY` | — | AWS secret key |
| `LICENSE_SERVER_URL` | `https://app.storno.ro` | License validation server (do not change) |
| `STORAGE_ENCRYPTION_KEY` | generated by `install.sh` | Key for stored credentials, ANAF tokens and TOTP secrets. See [Secrets at rest](#secrets-at-rest) |
| `ENCRYPT_SECRETS_ON_START` | `1` | Encrypt ANAF tokens and TOTP secrets left in plain text by an older release when the backend starts. `0` turns it off |
| `TELEMETRY_ENABLED` | `true` | Daily anonymous report to Storno.ro. `false` turns it off. See [Telemetry](/getting-started/telemetry) |

### Document email queue

Queued document emails use their own queue and worker, so a large send does not hold up other background jobs. The backend image includes the worker (supervisor program `messenger-email`, running `messenger:consume email`), so there is nothing to start.

The queue address is the value of `MESSENGER_TRANSPORT_DSN` followed by `_email`, which with the provided `docker-compose.yml` gives `redis://redis:6379/messages_email`. To use another one, set `MESSENGER_EMAIL_TRANSPORT_DSN` in `.env`.

---

## License Key

A license key connects your self-hosted instance to your Storno.ro subscription and unlocks the plan it was issued for. Only an organization on the Business plan can generate one. Without a key the instance runs as the Community edition with the Starter plan limits.

### Obtaining a License Key

1. Log in to [app.storno.ro](https://app.storno.ro)
2. Go to **Settings → Organization → Subscription** and pick the Business plan
3. Go to **Settings → Organization → License keys** and generate a new key
4. Copy the key and paste it in your `.env` file as `LICENSE_KEY`

### How Validation Works

- The key generated on the **License keys** page is a 64-character hex key. The instance checks it against the SaaS server every 6 hours. The request carries the key, the instance URL and four counters: organizations, active users, companies and invoices created this month. The plan comes from the server's answer
- If the SaaS server cannot be reached, the instance keeps the plan from the last valid answer until a sync succeeds
- A JWT license key is validated offline with an RSA signature check. Plan, features, and expiration are embedded in the JWT. When a JWT key expires or is invalid, the instance falls back to the Starter plan limits
- Every 6 hours the license sync sends the JWT to the SaaS server (`POST /api/v1/licensing/jwt-status`), which answers only whether the license key behind it is still active. A revoked key moves the instance to the Starter plan limits. If the server cannot be reached, the JWT keeps its plan
- The instance also asks the SaaS server for the latest version, cached for 6 hours
- Invoices, clients and other business data are never transmitted

### License Sync Command

The license is validated automatically every 6 hours, but you can also run it manually:

```bash
docker compose exec backend php bin/console app:license:sync
```

{% callout type="warning" %}
**After changing `LICENSE_KEY` in your `.env`**, you must restart the backend and run the sync command for the new key to take effect:
```bash
docker compose restart backend
docker compose exec -T backend php bin/console app:license:sync
```
{% /callout %}

---

## Reverse Proxy Setup

For production, place a reverse proxy (Nginx, Caddy, Traefik) in front of the services to handle SSL termination.

### Nginx Example

**Step 1:** Create an HTTP-only config at `/etc/nginx/sites-available/storno.conf`:

```nginx
server {
    listen 80;
    server_name app.storno.ro;

    # Frontend
    location / {
        proxy_pass http://127.0.0.1:8901;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # API
    location /api {
        proxy_pass http://127.0.0.1:8900;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 50M;
    }

    # WebSocket
    location /connection/websocket {
        proxy_pass http://127.0.0.1:8445;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

Enable the site:

```bash
ln -s /etc/nginx/sites-available/storno.conf /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```

**Step 2:** Install SSL with Certbot (Let's Encrypt). Certbot will automatically modify the nginx config to add HTTPS (port 443) and redirect HTTP to HTTPS:

```bash
# Install certbot (Ubuntu/Debian)
apt install certbot python3-certbot-nginx

# Obtain certificate and auto-configure nginx for SSL
certbot --nginx -d app.storno.ro

# Verify auto-renewal
certbot renew --dry-run
```

**Step 3:** Update your `.env` to match:

```bash
FRONTEND_URL=https://app.storno.ro
PUBLIC_API_BASE=https://app.storno.ro/api
CORS_ALLOW_ORIGIN=^https://app\.storno\.ro$
CENTRIFUGO_ALLOWED_ORIGINS=https://app.storno.ro
```

{% callout type="note" %}
`PUBLIC_API_BASE` is your `FRONTEND_URL` + `/api` — it is NOT a separate subdomain. The nginx config above proxies `/api` requests to the backend container.
{% /callout %}

---

## Upgrading

To upgrade to the latest version:

```bash
make update
```

Or manually:

```bash
docker compose pull
docker compose up -d
docker compose exec backend php bin/console doctrine:migrations:migrate --no-interaction
docker compose exec backend php bin/console cache:clear
```

If your `docker-compose.yml` is older than 2.7.69, download it again before the upgrade. The
older file does not pass `TELEMETRY_ENABLED`, `TELEMETRY_URL` and `ENCRYPT_SECRETS_ON_START` to
the backend, so a value you set for them in `.env` is ignored.

### Secrets at rest

ANAF access and refresh tokens and TOTP secrets are encrypted in the database with a key derived
from `STORAGE_ENCRYPTION_KEY`. A stored value looks like `enc:v1:...`. The same key already
protects the storage, mailer and e-invoice provider credentials.

What happens on an upgrade depends on the key:

- With `STORAGE_ENCRYPTION_KEY` set (the installer generates one), values are encrypted when
  they are written. From 2.7.69 the backend also encrypts the values an older release saved in
  plain text, once, when the container starts. The start log has one line for it:
  `Secrets at rest. Done: 3 rows changed, 0 skipped, 0 values failed.` Later starts change 0 rows.
- Without `STORAGE_ENCRYPTION_KEY`, nothing is encrypted and the instance works as before.
- With the key still at the template value (`CHANGE_ME_RUN_openssl_rand_hex_32` or `change_me`),
  the start does not encrypt the old values, because that key should be replaced first.

To run the same pass by hand, or to see what it would do:

```bash
docker compose exec backend php bin/console app:security:encrypt-secrets --dry-run
docker compose exec backend php bin/console app:security:encrypt-secrets
```

Keep a copy of `STORAGE_ENCRYPTION_KEY` outside the server, next to your database backups. A
backup restored without it cannot read these values: each company links ANAF again, users with
two-factor authentication sign in with a backup code, and the storage, mailer and e-invoice
provider credentials are entered again.

To change the key, or to set a real one in place of the template value:

```bash
# 1. With the old key still set, write the values back as plain text
docker compose exec backend php bin/console app:security:encrypt-secrets --decrypt
# 2. Put the new key in .env (openssl rand -hex 32), then recreate the backend
docker compose up -d backend
```

The start after step 2 encrypts the values with the new key. This covers ANAF tokens and TOTP
secrets only. Storage, mailer and e-invoice provider credentials saved under the old key have to
be entered again.

To roll back to a release older than 2.7.66, which cannot read `enc:v1:` values, set
`ENCRYPT_SECRETS_ON_START=0`, run the `--decrypt` command above, then start the older image.

### Centrifugo 5 to 6

The deployment files now run Centrifugo 6, whose configuration file has a different layout from version 5. `docker-compose.yml` and `centrifugo.json` belong together: an installation that keeps its old files stays on version 5 and keeps working, and one that takes the new `docker-compose.yml` must take the new `centrifugo.json` with it.

```bash
curl -O https://raw.githubusercontent.com/stornoro/storno/main/deploy/docker-compose.yml
curl -O https://raw.githubusercontent.com/stornoro/storno/main/deploy/centrifugo.json
docker compose pull centrifugo
docker compose up -d centrifugo
```

Nothing changes in `.env`: the same `CENTRIFUGO_*` variables are read. Connected browsers and phones reconnect on their own within a few seconds, and the notifications published during the switch are delivered after the reconnect. On Kubernetes the chart handles it; the existing `centrifugo.env` values keep their names.

---

## Backups

### Database

```bash
docker compose exec db mysqldump -u root -p storno > backup_$(date +%Y%m%d).sql
```

### Application Data

Back up the Docker volumes for persistent data:

```bash
# List volumes
docker volume ls | grep storno

# Backup database volume
docker run --rm -v storno_db_data:/data -v $(pwd):/backup alpine tar czf /backup/db_data.tar.gz /data

# Backup uploaded documents
docker run --rm -v storno_backend_var:/data -v $(pwd):/backup alpine tar czf /backup/backend_var.tar.gz /data
```

### Company-Level Backup

Storno.ro also supports per-company backup/restore through the API. Both run in the `async` queue worker, so the worker has to be running (the Docker image starts it under supervisord). Each call answers `202 Accepted` with a job whose status is `pending`; poll the status endpoint until it reads `completed` or `failed`. A job that shows no change for 3 hours is reported as `failed`.

```bash
# Start a backup: answers 202 with {"job": {"id": "...", "status": "pending", ...}}
curl -X POST https://your-instance/api/v1/backup \
  -H "Authorization: Bearer {token}" \
  -H "X-Company: {company_uuid}" \
  -H "Content-Type: application/json" \
  -d '{"includeFiles": true}'

# Poll until status is "completed", then download the archive
curl https://your-instance/api/v1/backup/{job_id}/status \
  -H "Authorization: Bearer {token}" \
  -H "X-Company: {company_uuid}"
curl -o backup.zip https://your-instance/api/v1/backup/{job_id}/download \
  -H "Authorization: Bearer {token}" \
  -H "X-Company: {company_uuid}"

# Restore: answers 202 with the restore job once the upload is stored
curl -X POST https://your-instance/api/v1/backup/restore \
  -H "Authorization: Bearer {token}" \
  -H "X-Company: {company_uuid}" \
  -F "file=@backup.zip" \
  -F "purgeExisting=false"

# Poll the restore; it runs in one transaction, so progress shows only at the end
curl https://your-instance/api/v1/backup/restore/{job_id}/status \
  -H "Authorization: Bearer {token}" \
  -H "X-Company: {company_uuid}"
```

---

## Troubleshooting

### Locked out of the admin area

Grant the role to an existing account, or take it back with `--revoke`:

```bash
docker compose exec backend php bin/console app:user:promote admin@yourdomain.com
docker compose exec backend php bin/console app:user:promote other@yourdomain.com --revoke
```

The command prints the roles before and after. It refuses to revoke the last active super admin. Reload the app after a grant.

### A shared account must not change its password

Lock the account to stop its user changing or resetting the password, or enrolling a passkey or two-factor authentication. Sign-in and the rest of the app keep working:

```bash
docker compose exec backend php bin/console app:user:lock-password demo@yourdomain.com
docker compose exec backend php bin/console app:user:lock-password demo@yourdomain.com --unlock
```

You can still set a new password with `app:user:change-password --email=demo@yourdomain.com`. The user file in the admin area shows `passwordLocked`.

### CPU at 100% or 504 Gateway Timeout with nobody using the app

Releases 2.7.53 to 2.7.99 restart a background worker at once when it cannot start, for instance
while Redis is unreachable. The restarts alone can take all the CPU of a small server. From
2.7.100 a failed worker waits 15 seconds before the next start.

```bash
# More than a handful of starts in a minute means a worker is in a start loop
docker compose logs --since 1m backend | grep -c spawned

# The lines before each "exited" give the reason
docker compose logs --tail 80 backend

# Redis and the database must be up and healthy
docker compose ps
```

Fix the reason the worker cannot start, then upgrade. To free the server in the meantime, stop
the workers. Scheduled jobs, e-Factura sync and emails wait until you start them again:

```bash
docker compose exec backend supervisorctl stop messenger: scheduler:
docker compose exec backend supervisorctl start messenger: scheduler:
```

### License validation fails

```bash
# Check license status
docker compose exec backend php bin/console app:license:sync

# Verify LICENSE_KEY is set
docker compose exec backend printenv LICENSE_KEY

# Test connectivity to SaaS
docker compose exec backend curl -s https://app.storno.ro/api/health
```

### Database connection refused

```bash
# Check if MySQL is healthy
docker compose ps db

# View MySQL logs
docker compose logs db
```

### WebSocket not connecting

Both the frontend and mobile app derive the WebSocket URL automatically from the current host (e.g. `https://factura.yourdomain.com` → `wss://factura.yourdomain.com/connection/websocket`). No extra configuration is needed.

1. **Ensure your reverse proxy** forwards WebSocket upgrades on `/connection/websocket` to the Centrifugo container (see the Nginx/Caddy examples above).

2. **Check Centrifugo** is running:
   ```bash
   docker compose logs centrifugo
   ```

### View application logs

```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f backend
docker compose logs -f frontend
```

