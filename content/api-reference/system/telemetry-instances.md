---
title: Instance Telemetry Report
description: Anonymous daily report that a self-hosted instance sends to the platform
---

# Instance Telemetry Report

Public endpoint that receives the daily report of a self-hosted instance. The instance calls it itself with `php bin/console app:telemetry:report`. You only need this page to audit what leaves your server or to run your own collector. See [Telemetry](/getting-started/telemetry#self-hosted-instances) for the full list of what is and is not sent.

The endpoint needs no authentication and is rate limited. It does not store the IP address of the sender. The IP is used only to count new instances per day.

---

## Send a Report

```http
POST /api/v1/telemetry/instances
```

### Request Body

```json
{
  "schema": 1,
  "instanceId": "00000000-0000-4000-8000-000000000000",
  "token": "<64 hex characters>",
  "version": "2.7.68",
  "edition": "community",
  "phpVersion": "8.2",
  "counts": {
    "organizations": 1,
    "users": 3,
    "companies": 2,
    "invoicesThisMonth": 41
  },
  "day": "2026-12-10",
  "events": { "invoice.created": 12 },
  "platforms": { "mobile": 4, "web": 17 }
}
```

| Field | Type | Description |
|-------|------|-------------|
| schema | integer | Report format version, currently `1` |
| instanceId | string | Random UUID made on first use |
| token | string | Token from the first accepted report. Leave it out of that first report and send it in every later one |
| version | string | Storno.ro version |
| edition | string | `community` or `licensed` |
| phpVersion | string | PHP major and minor version |
| counts | object | `organizations`, `users`, `companies` and `invoicesThisMonth` |
| day | string | `YYYY-MM-DD`, the day `events` and `platforms` belong to |
| events | object | Event name to number of times it happened that day |
| platforms | object | `mobile` and `web` event counts for that day |

### Response

The first accepted report of an unknown instance answers `202` with a token. The instance must store it and send it as `token` in every later report.

```json
{ "status": "accepted", "token": "<64 hex characters>" }
```

| Status | Description |
|--------|-------------|
| 202 | Report accepted. The body has a `token` only for a new instance |
| 202 without a token | A limit on new instances was reached (3 per client IP and 500 in total in 24 hours). Nothing is stored. Try again the next day |
| 400 | The report is invalid, or its `version` is newer than the version of the collector |
| 403 | The instance is known and the token is missing or wrong. Body: `{"error":"Instance token mismatch."}` |
| 429 | The rate limit is exceeded |

If an instance lost its token, delete the two `telemetry.*` rows in its `app_setting` table. It registers as a new instance on the next run.

### Licensed installs

An install with a license key (not the offline JWT kind) also sends a license fingerprint and a signature, an HMAC derived from the key. The key itself is never sent. The collector checks the signature and stores only a `verified` flag, not which license it was.

### Print the payload without sending it

```bash
php bin/console app:telemetry:report --dry-run
```

The token is printed as `<hidden>`.
