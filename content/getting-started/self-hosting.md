---
title: Self-Hosting
description: Deploy Storno.ro on your own infrastructure using Docker.
---

# Self-Hosting

Storno.ro can be deployed on your own servers using Docker. Self-hosted instances connect to the Storno.ro SaaS for license validation and plan management, while all your data stays on your infrastructure.

## Prerequisites

- Docker and Docker Compose installed
- Optional: a license key from [app.storno.ro/settings/billing](https://app.storno.ro/settings/billing). Without one the instance runs as the Community edition with the Starter plan limits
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

Open `http://localhost:8901` in your browser (or your configured domain) and log in.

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

---

## License Key

A license key connects your self-hosted instance to your Storno.ro subscription and unlocks the plan it was issued for. Without a key the instance runs as the Community edition with the Starter plan limits.

### Obtaining a License Key

1. Log in to [app.storno.ro](https://app.storno.ro)
2. Go to **Settings → Billing**
3. Go to **Settings → Licensing** and generate a new key
5. Copy the key and paste it in your `.env` file as `LICENSE_KEY`

### How Validation Works

- A JWT license key is validated offline with an RSA signature check, with no network call to the SaaS server
- Plan, features, and expiration are embedded in the JWT
- A legacy non-JWT key is checked against the SaaS server every 6 hours. The request carries the key, the instance URL and four counters: organizations, active users, companies and invoices created this month
- When the key expires or is invalid, the instance falls back to the Starter plan limits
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

Storno.ro also supports per-company backup/restore through the API:

```bash
# Export company data
curl -X POST https://your-instance/api/v1/backup/export \
  -H "Authorization: Bearer {token}" \
  -H "X-Company: {company_uuid}"

# Import company data
curl -X POST https://your-instance/api/v1/backup/import \
  -H "Authorization: Bearer {token}" \
  -H "X-Company: {company_uuid}" \
  -F "file=@backup.zip"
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

