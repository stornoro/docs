---
title: Telemetry
description: What usage and instance telemetry Storno.ro collects, how it is used, and how to opt out.
---

# Telemetry

Storno.ro collects anonymous usage telemetry from mobile clients to improve the product. Telemetry is **opt-out** and **never includes** customer financial data, invoice contents, client details, or any personally identifiable information (PII).

---

## What Data Is Collected

Each telemetry event contains:

| Field | Description | Example |
|-------|-------------|---------|
| `event` | Action name (dot-separated) | `invoice.created` |
| `properties` | Optional metadata about the action | `{ "method": "email" }`, `{ "refund": true }` |
| `platform` | Client platform identifier | `mobile`, `web` |
| `app_version` | App version string | `1.4.2` |
| `timestamp` | ISO 8601 timestamp of the event | `2026-03-05T14:30:00Z` |
| `user_id` | Internal user UUID | — |
| `company_id` | Active company UUID (from `X-Company` header) | — |

### Events Tracked

**Invoicing**

| Event | Properties | Triggered When |
|-------|-----------|---------------|
| `invoice.created` | `refund` (boolean) | A new invoice is created |
| `invoice.issued` | — | An invoice is finalized |
| `invoice.sent_email` | — | An invoice is emailed to a client |
| `invoice.payment_recorded` | — | A payment is recorded on an invoice |
| `invoice.exported_pdf` | — | An invoice PDF is downloaded |
| `invoice.deleted` | — | An invoice is deleted |

**Clients**

| Event | Properties | Triggered When |
|-------|-----------|---------------|
| `client.created` | `fromRegistry` (boolean) | A new client is created |
| `client.updated` | — | A client is updated |
| `client.deleted` | — | A client is deleted |

**e-Factura**

| Event | Properties | Triggered When |
|-------|-----------|---------------|
| `efactura.submitted` | — | An invoice is submitted to ANAF |
| `efactura.token_connected` | — | ANAF OAuth token is connected |
| `efactura.sync_triggered` | — | e-Factura sync is manually triggered |

**Documents**

| Event | Properties | Triggered When |
|-------|-----------|---------------|
| `document.proforma_created` | — | A proforma invoice is created |
| `document.receipt_created` | — | A receipt is created |
| `document.delivery_note_created` | — | A delivery note is created |

**Account**

| Event | Properties | Triggered When |
|-------|-----------|---------------|
| `account.logged_in` | `method` (`email`, `google`, `passkey`) | User logs in |
| `account.registered` | — | New account is created |
| `account.company_switched` | — | User switches active company |
| `account.language_changed` | — | User changes language |
| `account.push_enabled` | — | Push notifications are enabled |

---

## What Is NOT Collected

- Invoice amounts, line items, or totals
- Client names, addresses, CUI/CIF, or bank accounts
- Product names or prices
- Email addresses or phone numbers
- File contents (PDFs, XMLs)
- IP addresses or geolocation
- Device identifiers or advertising IDs

---

## How Data Is Sent

Events are batched on the client and sent to `POST /api/v1/telemetry` in groups of up to 100 events. The mobile app flushes events every 30 seconds or when the batch reaches 10 events, whichever comes first.

Telemetry requests are fire-and-forget — failures are silently ignored and never block the user interface.

---

## How Data Is Used

Telemetry helps us:

- **Identify popular features** — prioritize improvements for the most-used workflows
- **Detect underused features** — investigate whether features need better discoverability or UX
- **Monitor adoption** — track platform usage (mobile vs. web) and app version distribution
- **Improve reliability** — spot patterns in user workflows that may reveal edge cases

Telemetry data is only accessible to Storno.ro platform administrators via the admin dashboard.

---

## Self-hosted instances

Starting with release 2.7.68, a self-hosted instance sends one anonymous report a day to the Storno.ro SaaS. It is on unless you switch it off. The report tells us how many installs are running, which versions and editions they use, and roughly how big they are, so we know which versions to keep supporting.

The instance sends the report with `php bin/console app:telemetry:report`, scheduled daily at 03:17. The command does nothing on the SaaS itself.

### What an instance reports

The report is one JSON document sent to `POST {TELEMETRY_URL}/api/v1/telemetry/instances`:

```json
{
  "schema": 1,
  "instanceId": "00000000-0000-4000-8000-000000000000",
  "token": "<token received on the first report>",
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
  "events": { "invoice.created": 12, "invoice.issued": 9 },
  "platforms": { "mobile": 4, "web": 17 }
}
```

| Field | Description | Example |
|-------|-------------|---------|
| `schema` | Version of the report format | `1` |
| `instanceId` | Random UUID generated the first time the instance reports. It is not derived from anything on the server | `00000000-0000-4000-8000-000000000000` |
| `token` | Secret the platform returned on the first accepted report. Left out of the first report. `--dry-run` prints it as `<hidden>` | `<hidden>` |
| `version` | Storno.ro version the instance runs | `2.7.68` |
| `edition` | `community` without a license key, `licensed` with one | `community` |
| `phpVersion` | PHP major and minor version | `8.2` |
| `counts.organizations` | Number of organizations | `1` |
| `counts.users` | Number of users | `3` |
| `counts.companies` | Number of companies | `2` |
| `counts.invoicesThisMonth` | Invoices created in the current month | `41` |
| `day` | The day the event counts belong to | `2026-12-10` |
| `events` | How many times each usage event from the list above happened that day | `{ "invoice.created": 12 }` |
| `platforms` | How many events came from mobile and from web that day | `{ "mobile": 4, "web": 17 }` |

### How fake reports are limited

The report endpoint is public, so it has protections against invented installs.

- The first accepted report of a new instance gets a random token back. The instance stores it and sends it with every later report. A known instance without the right token is refused with `403`, so nobody can overwrite the data of another install.
- Each client IP can register at most 3 new instances in 24 hours, and the platform accepts at most 500 new instances in 24 hours. Over a limit the answer is still `202` but without a token and nothing is stored. The instance tries again the next day. The IP address is used only for these counters and is not stored with the report.
- A report with a version newer than the one the collector runs is rejected with `400`.

If an instance gets `403` because its token was lost, delete the two `telemetry.*` rows in the `app_setting` table. The next run registers it as a new instance.

### Verified and established instances

An install with a license key (not the offline JWT kind) adds a license fingerprint and a signature to its report. The signature is an HMAC derived from the key. The key itself is never sent. The platform checks the signature and stores only a yes or no flag, `verified`, not which license it was. A report from a licensed install can be tied to its license at the moment it is checked. A report from a community install cannot, so its numbers are indicative.

An instance is established once it has reported on at least 3 different days in the last 90. The admin view counts established instances in the main numbers and shows the others as new.

### What is never sent

- The URL or host name of the instance
- Names, email addresses or phone numbers
- CUI/CIF or any other company identifier
- User ids and company ids
- The license key (a licensed install sends only a fingerprint and a signature derived from it)
- Invoice amounts, line items, clients or products

The collector on the SaaS does not store the IP address of the sender.

### See the exact payload

Print the report without sending it:

```bash
php bin/console app:telemetry:report --dry-run
```

The output is the JSON that would be sent, and nothing leaves the server. The token is printed as `<hidden>`.

### Turn it off

Set the environment variable and restart the backend:

```bash
TELEMETRY_ENABLED=false
```

With this setting the instance sends no report. It also stops storing usage events locally: `POST /api/v1/telemetry` still answers `202`, and the events are discarded. To send the report to another address, set `TELEMETRY_URL`. Both variables are listed in the [environment variables](/getting-started/environment-variables#self-hosted) reference.

---

## Opting Out

### Self-hosted instances

Set `TELEMETRY_ENABLED=false`, as described above. No data leaves your infrastructure after that.

### SaaS

Telemetry collection on the SaaS platform is enabled by default. If you would like your data excluded, contact [support@storno.ro](mailto:support@storno.ro).
