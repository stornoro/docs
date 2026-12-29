---
title: Environment Variables
description: Complete reference for all backend environment variables used in Storno.ro deployments.
---

# Environment Variables

Complete reference for configuring a Storno.ro deployment. All variables are set in `.env.local` (development) or passed as environment variables (Docker / production).

---

## Core

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `APP_SECRET` | Yes | — | Symfony application secret. Use a random 32+ character string. |
| `APP_ENV` | No | `dev` | Environment: `dev`, `prod`, or `test` |
| `DATABASE_URL` | Yes | — | MySQL connection string, e.g. `mysql://user:pass@127.0.0.1:3306/storno` |
| `FRONTEND_URL` | Yes | — | Frontend URL for CORS origins and email links, e.g. `https://app.storno.ro` |
| `PUBLIC_API_BASE` | Yes | — | How the browser reaches the API. For single-domain setups this is `FRONTEND_URL` + `/api` (e.g. `https://app.storno.ro/api`), NOT a separate subdomain. |
| `CORS_ALLOW_ORIGIN` | No | localhost | CORS allowed origins regex. Must match your `FRONTEND_URL`. Example: `^https://app\.storno\.ro$` |

## Authentication

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `JWT_PASSPHRASE` | Yes | — | Passphrase for JWT RSA key pair |
| `REGISTRATION_ENABLED` | No | `1` | Set to `0` to disable public registration |
| `GOOGLE_CLIENT_ID` | No | — | Google OAuth client ID for Google Sign-In. In Docker Compose, this single value is mapped to `OAUTH_GOOGLE_CLIENT_ID` (backend) and `NUXT_PUBLIC_GOOGLE_CLIENT_ID` (frontend) automatically. |
| `GOOGLE_CLIENT_SECRET` | No | — | Google OAuth client secret. Mapped to `OAUTH_GOOGLE_CLIENT_SECRET` (backend) in Docker Compose. |
| `TURNSTILE_SECRET_KEY` | No | — | Cloudflare Turnstile secret key for bot protection on login/register. If empty, captcha validation is skipped. |
| `TURNSTILE_SITE_KEY` | No | — | Cloudflare Turnstile site key. If empty, a test key is used (always passes). Get keys from [Cloudflare dashboard](https://dash.cloudflare.com/?to=/:account/turnstile). |
| `META_PIXEL_ID` | No | — | Meta (Facebook) Pixel / dataset id. When set together with `META_CAPI_ACCESS_TOKEN`, a completed registration is reported server-side to the Conversions API as a `CompleteRegistration` event, with the email SHA-256 hashed, only when the visitor accepted marketing cookies in the banner on storno.ro or app.storno.ro (the shared `cookie_consent` cookie, sent as `attribution.consent`). Sign-ups without that consent, including those from the mobile app, are not reported. Leave empty to disable. |
| `META_CAPI_ACCESS_TOKEN` | No | — | Conversions API access token, generated in Events Manager → pixel → Settings → Conversions API. |
| `META_CAPI_TEST_EVENT_CODE` | No | — | Test event code from Events Manager → Test events; set only while validating the integration. |
| `NUXT_PUBLIC_META_PIXEL_ID` | No | — | Landing site only (`landing/.env`): the same Pixel id, loaded in the browser after the visitor accepts cookies. Adds `PageView` per route so ad clicks can be matched to visits; sign-ups are reported server-side, with the same consent rule. Leave empty to disable. |

## ANAF / e-Factura

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OAUTH_ANAF_CLIENT_ID` | No | — | ANAF OAuth client ID for e-Factura API access. Register at [ANAF API portal](https://www.anaf.ro/anaf/internet/ANAF/servicii_online/inreg_api). |
| `OAUTH_ANAF_CLIENT_SECRET` | No | — | ANAF OAuth client secret |
| `OAUTH_ANAF_CLIENT_REDIRECT_URI` | No | — | OAuth callback URL registered with ANAF. Must be `https://<your-domain>/auth/callback/anaf/` (e.g. `https://app.storno.ro/auth/callback/anaf/`). |
| `REDIRECT_AFTER_OAUTH` | No | — | Frontend URL to redirect to after ANAF OAuth flow |

## Email

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `MAILER_DSN` | Yes | — | Mail transport DSN, e.g. `ses+smtp://KEY:SECRET@email.eu-west-1.amazonaws.com` |
| `MAIL_FROM` | No | `noreply@storno.ro` | Default sender email address |

## Storage (S3)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `AWS_S3_BUCKET` | Yes | — | S3 bucket name for file storage (PDFs, XMLs, attachments) |
| `AWS_DEFAULT_REGION` | No | `us-east-1` | AWS region for S3 |
| `AWS_ACCESS_KEY_ID` | Yes | — | AWS IAM access key |
| `AWS_SECRET_ACCESS_KEY` | Yes | — | AWS IAM secret key |
| `STORAGE_ENCRYPTION_KEY` | No | — | Encryption key for stored credentials: storage, mailer and e-invoice provider settings, ANAF tokens and TOTP secrets. Without it ANAF tokens and TOTP secrets are stored in plain text. Changing it makes the values already encrypted unreadable, see [Secrets at rest](/getting-started/self-hosting#secrets-at-rest) |
| `ENCRYPT_SECRETS_ON_START` | No | `1` | At container start, encrypt the ANAF tokens and TOTP secrets an older release saved in plain text (from 2.7.69). Does nothing without `STORAGE_ENCRYPTION_KEY`. Set to `0` to turn it off, for instance before a rollback |

## Queue & Cache

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `REDIS_URL` | No | `redis://localhost:6379` | Redis connection URL. Used for cache and message queue in production. |
| `MESSENGER_EMAIL_TRANSPORT_DSN` | No | `MESSENGER_TRANSPORT_DSN` followed by `_email` | Queue of document emails, for example `redis://redis:6379/messages_email`. The image runs a separate worker for it (supervisor program `messenger-email`, `messenger:consume email`) |

{% callout type="note" %}
In development, the message queue and cache use the filesystem/database automatically. Redis is only required in production.
{% /callout %}

## Real-time (Centrifugo)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `CENTRIFUGO_API_URL` | No | — | Centrifugo HTTP API URL, e.g. `http://centrifugo:8000/api` |
| `CENTRIFUGO_API_KEY` | No | — | Centrifugo API key for server-to-server calls |
| `CENTRIFUGO_TOKEN_HMAC_SECRET` | No | — | HMAC secret for generating client connection tokens |

## Push Notifications

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `FIREBASE_CREDENTIALS` | No | — | Firebase service-account JSON (path or inline) for sending mobile push notifications directly. |
| `PUSH_RELAY_URL` | No | `https://hub.storno.ro` (Docker Compose) | Push relay for instances without their own Firebase key; tried before direct FCM. Set it to an empty value to disable the relay and send through `FIREBASE_CREDENTIALS`. |
| `PUSH_RELAY_SECRET` | No | — | Optional bearer secret for the relay. |

## AI product grouping

Optional. `app:products:ai-group` asks a model which products are the same product worded differently and which category each one goes in. The groups become suggestions on the product list, which the user merges or dismisses; nothing is merged without the user. Categories are set on products that have none. It runs only when you start it; nothing schedules it. With all of these empty the command prints that no provider is set, and nothing else in the app changes. One provider is enough. See [Grouping suggestions](/api-reference/products/grouping-suggestions) for what is sent to the model.

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `ANTHROPIC_API_KEY` | No | — | Turns on the Anthropic provider (Claude Messages API). |
| `ANTHROPIC_MODEL` | No | `claude-haiku-5-5` | Model for the Anthropic provider. |
| `OPENAI_API_KEY` | No | — | Turns on the OpenAI-compatible provider (`POST {OPENAI_BASE_URL}/chat/completions`). Needs `OPENAI_MODEL`. |
| `OPENAI_BASE_URL` | No | `https://api.openai.com/v1` | Any server that speaks the OpenAI chat completions API. |
| `OPENAI_MODEL` | With `OPENAI_API_KEY` | — | Model name. There is no default. |
| `OLLAMA_BASE_URL` | No | — | Turns on the Ollama provider, for example `http://ollama:11434`. Needs `OLLAMA_MODEL`. |
| `OLLAMA_MODEL` | With `OLLAMA_BASE_URL` | — | Model name in Ollama. |
| `AI_PROVIDER` | No | — | `anthropic`, `openai` or `ollama`. Picks one when several are set; without it the order is anthropic, openai, ollama. |

## Stripe (Payments)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `STRIPE_SECRET_KEY` | No | — | Stripe API secret key |
| `STRIPE_PUBLISHABLE_KEY` | No | — | Stripe publishable key (exposed to frontend) |
| `STRIPE_WEBHOOK_SECRET` | No | — | Signing secret for Stripe webhook verification |
| `STRIPE_CONNECT_WEBHOOK_SECRET` | No | — | Signing secret for Stripe Connect webhooks |
| `STRIPE_PLATFORM_FEE_PERCENT` | No | `2.0` | Platform fee percentage for Stripe Connect payments |

## PDF & Validation

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `WKHTMLTOPDF_PATH` | No | `/usr/local/bin/wkhtmltopdf` | Path to wkhtmltopdf binary for PDF generation |
| `JAVA_SERVICE_URL` | No | `http://127.0.0.1:8082` | Java service URL for UBL XML validation and digital signatures |

## Self-Hosted

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `LICENSE_KEY` | No | — | License key for self-hosted instances. Without it the instance runs as the Community edition. Obtain from [Licensing](/concepts/licensing). |
| `LICENSE_SERVER_URL` | No | `https://api.storno.ro` | License validation server URL |
| `TELEMETRY_ENABLED` | No | `true` | Daily anonymous report to the Storno.ro SaaS (from 2.7.68). Set to `false` to send nothing and to stop storing usage events locally. See [Telemetry](/getting-started/telemetry#self-hosted-instances). |
| `TELEMETRY_URL` | No | `https://api.storno.ro` | Server that receives the report |

---

## Minimal Configuration

For a minimal self-hosted deployment, these variables are required:

```bash
APP_SECRET=your-random-secret-string-here
APP_ENV=prod
DATABASE_URL=mysql://storno:password@db:3306/storno
JWT_PASSPHRASE=your-jwt-passphrase
FRONTEND_URL=https://your-domain.com
MAILER_DSN=smtp://user:pass@smtp.example.com:587
AWS_S3_BUCKET=your-bucket
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=your-secret
LICENSE_KEY=your-license-key
```

Generate the JWT key pair after setting the passphrase:

```bash
php bin/console lexik:jwt:generate-keypair
```
