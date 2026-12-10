---
title: Admin Health
description: Platform health across all customers, read-only (SUPER_ADMIN only)
---

# Admin Health

Read-only views of what is broken on the platform right now: ANAF connections, failing documents, the failed message queue and failed background jobs, across every customer. Soft-deleted companies and organizations are left out. Requires `ROLE_SUPER_ADMIN`.

These routes only read. They do not retry, delete or fix anything.

---

## Get Health Summary

```http
GET /api/v1/admin/health/summary
```

One call with the counts that the other routes list in detail.

### Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| Authorization | string | Yes | Bearer token (SUPER_ADMIN required) |

### Response

```json
{
  "anaf": {
    "tokensExpired": 3,
    "tokensExpiringSoon": 2,
    "companiesTokenExpired": 4,
    "companiesTokenExpiringSoon": 2,
    "companiesSyncStale": 5,
    "companiesSpvError": 1,
    "invoicesRejected": 7,
    "einvoiceSubmissionsFailed": 2,
    "etransportFailed": 0,
    "declarationsFailed": 1
  },
  "queue": {
    "failed": 0,
    "pending": 12
  },
  "failures": {
    "webhook": 4,
    "import": 1,
    "backup": 0,
    "push": 9
  },
  "windows": {
    "anafDays": 30,
    "failuresDays": 7,
    "tokenExpiringDays": 7,
    "syncStaleHours": 48
  },
  "generatedAt": "2026-12-10T09:00:00+00:00"
}
```

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| anaf.tokensExpired | integer | ANAF tokens of active users that are past their expiry |
| anaf.tokensExpiringSoon | integer | Tokens that expire within `windows.tokenExpiringDays` |
| anaf.companiesTokenExpired | integer | Companies whose serving token is expired |
| anaf.companiesTokenExpiringSoon | integer | Companies whose serving token expires soon |
| anaf.companiesSyncStale | integer | Companies with sync on and no sync for `windows.syncStaleHours` hours |
| anaf.companiesSpvError | integer | Companies with an SPV access error recorded |
| anaf.invoicesRejected | integer | Invoices with status `rejected`, updated in the last `windows.anafDays` days |
| anaf.einvoiceSubmissionsFailed | integer | e-Invoice submissions with status `rejected` or `error`, same window |
| anaf.etransportFailed | integer | Delivery notes with e-Transport status `validation_failed`, `upload_failed`, `nok` or `pending_timeout`, same window |
| anaf.declarationsFailed | integer | Declarations with status `error` or `rejected`, same window |
| queue.failed | integer | Messages in the failed queue |
| queue.pending | integer\|null | Messages waiting on the async transport. `null` when the transport cannot be counted |
| failures.webhook | integer | Failed webhook deliveries in the last `windows.failuresDays` days |
| failures.import | integer | Failed import jobs, same window |
| failures.backup | integer | Failed backup jobs, same window |
| failures.push | integer | Notifications whose push send failed, same window |
| windows | object | The fixed windows the counts use |
| generatedAt | string | When the answer was computed |

---

## List ANAF Problems per Company

```http
GET /api/v1/admin/health/anaf
```

List the companies that have at least one ANAF problem. Companies with the most problems come first, then by name.

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 10, max: 20, larger values are clamped) |
| days | integer | No | Window for counting failed documents (default: 30, max: 365) |
| problem | string | No | Only companies with this problem: `token`, `sync`, `spv`, `invoices`, `etransport` or `declarations` |
| search | string | No | Partial match on company name or CUI. A leading `RO` on the CUI is ignored |

### Problems

| Value | A company has it when |
|-------|-----------------------|
| `token` | The serving token is expired or expires within 7 days, or there is no token and sync is on |
| `sync` | Sync is on and the last sync is older than 48 hours (or there was none and the company is older than 48 hours) |
| `spv` | An SPV access error is recorded |
| `invoices` | It has rejected invoices or failed e-Invoice submissions in the window |
| `etransport` | It has failed e-Transport delivery notes in the window |
| `declarations` | It has failed declarations in the window |

The serving token follows the same rule as the sync: a company in exclusive mode uses only the token bound to it. Any other company uses the non-exclusive tokens of its organization members, and the latest expiry decides.

### Response

```json
{
  "data": [
    {
      "company": { "id": "11111111-1111-4111-8111-111111111111", "name": "Example SRL", "cif": 12345678 },
      "organization": {
        "id": "22222222-2222-4222-8222-222222222222",
        "name": "Example SRL",
        "ownerEmail": "owner@example.com",
        "ownerId": "0193a1b2-0000-7000-8000-000000000003"
      },
      "problems": ["token", "sync"],
      "token": {
        "state": "expired",
        "expireAt": "2026-12-01T08:00:00+00:00",
        "lastUsedAt": "2026-11-30T21:15:00+00:00",
        "exclusive": false
      },
      "sync": { "enabled": true, "lastSyncedAt": "2026-12-01T05:00:00+00:00", "stale": true },
      "spv": { "accessError": null, "accessErrorAt": null },
      "invoices": { "rejected": 0, "lastError": null },
      "einvoiceSubmissions": { "failed": 0, "lastError": null },
      "etransport": { "failed": 0, "lastError": null },
      "declarations": { "failed": 0, "lastError": null }
    }
  ],
  "total": 14,
  "page": 1,
  "limit": 10,
  "days": 30,
  "problem": null
}
```

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| company | object | `id`, `name` and `cif` (integer, without `RO`) |
| organization | object | `id`, `name`, `ownerEmail` and `ownerId` (the first owner who joined, or `null`) |
| problems | array | The problem values that apply |
| token.state | string | `none`, `expired`, `expiring` (within 7 days) or `valid` |
| token.expireAt | string\|null | Expiry of the serving token |
| token.lastUsedAt | string\|null | Last use of the serving token |
| token.exclusive | boolean | `true` when the company is bound to one token |
| sync.enabled | boolean | Whether sync is on for the company |
| sync.lastSyncedAt | string\|null | Last successful sync |
| sync.stale | boolean | Same test as the `sync` problem |
| spv.accessError | string\|null | SPV access error text, cut to 500 characters |
| spv.accessErrorAt | string\|null | When the error was recorded |
| invoices.rejected | integer | Rejected invoices in the window |
| einvoiceSubmissions.failed | integer | Failed e-Invoice submissions in the window |
| etransport.failed | integer | Failed e-Transport delivery notes in the window |
| declarations.failed | integer | Failed declarations in the window |
| *.lastError | string\|null | Latest error text of that kind in the window, cut to 500 characters |
| total | integer | Companies matching the filters |
| days | integer | Window used |
| problem | string\|null | Filter used |

An unknown `problem` answers `400` with the allowed values.

---

## Get ANAF Detail for a Company

```http
GET /api/v1/admin/health/anaf/{companyId}
```

The row above for one company, with the candidate tokens and the failing documents.

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| companyId | string | Company UUID |

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| days | integer | No | Window for failing documents (default: 30, max: 365) |

### Response

The fields of the list row, with error texts cut to 2000 characters, plus:

```json
{
  "token": {
    "state": "expired",
    "expireAt": "2026-12-01T08:00:00+00:00",
    "lastUsedAt": "2026-11-30T21:15:00+00:00",
    "exclusive": false,
    "candidates": [
      {
        "id": "33333333-3333-4333-8333-333333333333",
        "label": "Example token",
        "userEmail": "owner@example.com",
        "state": "expired",
        "expireAt": "2026-12-01T08:00:00+00:00",
        "lastUsedAt": "2026-11-30T21:15:00+00:00",
        "exclusive": false,
        "hasRefreshToken": true,
        "validatedForCif": true
      }
    ]
  },
  "days": 30,
  "documents": {
    "invoices": [
      {
        "id": "44444444-4444-4444-8444-444444444444",
        "number": "EX-0001",
        "date": "2026-11-20",
        "status": "rejected",
        "anafStatus": "nok",
        "errorMessage": "Example error text",
        "updatedAt": "2026-11-20T10:00:00+00:00"
      }
    ],
    "einvoiceSubmissions": [],
    "etransport": [],
    "declarations": []
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| token.candidates | array | Every token that could serve the company, best first. For an exclusive company only the bound token |
| token.candidates[].validatedForCif | boolean | Whether the token was validated for this company's CUI |
| token.candidates[].hasRefreshToken | boolean | Whether the token can renew itself. The token values are never returned |
| documents.invoices | array | Up to 20 rejected invoices: `id`, `number`, `date`, `status`, `anafStatus`, `errorMessage`, `updatedAt` |
| documents.einvoiceSubmissions | array | Up to 20 failed submissions: `id`, `invoiceId`, `number`, `date`, `status`, `provider`, `errorMessage`, `updatedAt` |
| documents.etransport | array | Up to 20 failed delivery notes: `id`, `number`, `date`, `status`, `uploadId`, `errorMessage`, `updatedAt` |
| documents.declarations | array | Up to 20 failed declarations: `id`, `number` (for example `D300 2026-10`), `date`, `status`, `type`, `year`, `month`, `periodType`, `errorMessage`, `updatedAt` |

A company id that is not a UUID, does not exist or is deleted answers `404`.

---

## Inspect the Failed Queue

```http
GET /api/v1/admin/health/queue
```

The failed message queue and the pending count.

### Response

```json
{
  "failed": 2,
  "pending": 5,
  "asyncTransport": "redis",
  "messages": [
    {
      "id": 1042,
      "messageClass": "App\\Message\\ExampleMessage",
      "failedAt": "2026-12-09T22:10:00+00:00",
      "errorClass": "RuntimeException",
      "errorMessage": "Example error text",
      "retryCount": 3,
      "originalTransport": "async"
    }
  ],
  "byClass": [
    { "messageClass": "App\\Message\\ExampleMessage", "count": 2 }
  ],
  "byClassScanned": 2,
  "byClassTruncated": false
}
```

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| failed | integer | Messages in the failed queue |
| pending | integer\|null | Messages waiting on the async transport, `null` when it cannot be read |
| asyncTransport | string | `doctrine`, `redis` or `unknown` |
| messages | array | The 50 latest failed messages, newest first. Error text is cut to 500 characters |
| messages[].id | integer | Row id in the failed queue |
| messages[].messageClass | string\|null | Message class |
| messages[].errorClass | string\|null | Class of the last exception |
| messages[].retryCount | integer | Highest retry count recorded |
| messages[].originalTransport | string\|null | Transport the message came from |
| byClass | array | Failed messages per class, largest first |
| byClassScanned | integer | Rows read for `byClass` (at most 10000) |
| byClassTruncated | boolean | `true` when there are more failed messages than were scanned |

---

## List Failed Jobs

```http
GET /api/v1/admin/health/failures
```

Failed background jobs of one kind, newest first.

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| kind | string | Yes | `webhook`, `import`, `backup` or `push` |
| days | integer | No | Window in days (default: 7, max: 365) |
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 10, max: 20, larger values are clamped) |

A missing or unknown `kind` answers `400` with the allowed values.

### Response

```json
{
  "data": [
    {
      "id": "55555555-5555-4555-8555-555555555555",
      "kind": "webhook",
      "status": "failed",
      "occurredAt": "2026-12-09T14:00:00+00:00",
      "error": "Example error text",
      "organization": { "id": "22222222-2222-4222-8222-222222222222", "name": "Example SRL" },
      "company": { "id": "11111111-1111-4111-8111-111111111111", "name": "Example SRL", "cif": 12345678 },
      "user": null,
      "details": {
        "eventType": "invoice.issued",
        "url": "https://example.com/hook",
        "attempt": 3,
        "responseStatusCode": 500
      }
    }
  ],
  "total": 4,
  "page": 1,
  "limit": 10,
  "days": 7,
  "kind": "webhook"
}
```

`organization`, `company` and `user` are `null` when the row has none. `error` is cut to 500 characters. The webhook URL is returned without its query string.

### Details per kind

| Kind | Fields in `details` |
|------|---------------------|
| `webhook` | `eventType`, `url`, `attempt`, `responseStatusCode` |
| `import` | `importType`, `source`, `originalFilename`, `errorCount`, `totalRows`. `error` is the first import error |
| `backup` | `type`, `currentStep` |
| `push` | `notificationType`, `title`. `status` is always `push_error` and `error` is the push error. For a notification without a company, the organization is the first one of the user |

### Error Responses

| Status | Description |
|--------|-------------|
| 400 | Unknown `problem` or `kind` |
| 401 | Unauthorized, invalid authentication |
| 403 | Forbidden, requires SUPER_ADMIN role |
| 404 | Company not found (company detail only) |
