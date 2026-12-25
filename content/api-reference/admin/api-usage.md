---
title: Admin API Usage
description: Which API routes are used and who calls them, with abuse flags (SUPER_ADMIN only)
---

# Admin API Usage

Read-only views of API traffic across the platform: which routes are called, through which channel, and which callers look abusive. Requires `ROLE_SUPER_ADMIN`.

Counters are kept per UTC hour and per route or caller, for 90 days. A window is a whole number of hours counted back from now. Every route is read-only.

A caller is one of:

| Type | What it is |
|------|------------|
| `api_key` | An API key |
| `oauth` | An OAuth client |
| `user` | A signed-in user |
| `ip` | The IP address of an unauthenticated request |

---

## Get Route Usage

```http
GET /api/v1/admin/api-usage
```

Totals, a split per channel, status code counts, a time series and the busiest routes.

### Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| Authorization | string | Yes | Bearer token (SUPER_ADMIN required) |

### Query Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| hours | integer | No | Window in hours, 1 to 2160 (default: 24) |
| channel | string | No | Only count one channel: `web`, `mobile`, `api_key`, `oauth` or `anonymous` |
| routes | integer | No | How many routes to return, 1 to 500 (default: 50) |

### Response

```json
{
  "hours": 24,
  "from": "2026-12-23T09:00:00+00:00",
  "to": "2026-12-24T09:00:00+00:00",
  "channel": null,
  "totals": {
    "hits": 18450,
    "clientErrors": 312,
    "serverErrors": 4,
    "denied": 41,
    "throttled": 6,
    "avgMs": 87,
    "apiKeys": 5,
    "oauthClients": 2,
    "users": 38,
    "anonymousIps": 14
  },
  "channels": [
    { "channel": "web", "hits": 12100, "errors": 190, "avgMs": 92 },
    { "channel": "api_key", "hits": 4300, "errors": 98, "avgMs": 61 }
  ],
  "statuses": [
    { "status": 200, "hits": 17800 },
    { "status": 404, "hits": 240 }
  ],
  "series": [
    { "bucket": "2026-12-23T09:00:00+00:00", "hits": 640, "errors": 9 }
  ],
  "routes": [
    {
      "route": "api_v1_invoices_list",
      "path": "/api/v1/invoices",
      "method": "GET",
      "hits": 2310,
      "share": 0.1252,
      "clientErrors": 12,
      "serverErrors": 0,
      "throttled": 0,
      "avgMs": 74
    }
  ]
}
```

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| hours | integer | Window used |
| from, to | string | ISO 8601 start and end of the window |
| channel | string\|null | The channel filter, `null` when not set |
| totals.hits | integer | Requests in the window |
| totals.clientErrors | integer | Requests answered with any 4xx status |
| totals.serverErrors | integer | Requests answered with a 5xx status |
| totals.denied | integer | Requests answered 401 or 403 |
| totals.throttled | integer | Requests answered 429 |
| totals.avgMs | integer | Average response time in milliseconds |
| totals.apiKeys | integer | Distinct API keys that called |
| totals.oauthClients | integer | Distinct OAuth clients that called |
| totals.users | integer | Distinct signed-in users that called |
| totals.anonymousIps | integer | Distinct IP addresses of unauthenticated requests |
| channels | array | One row per channel with `channel`, `hits`, `errors` and `avgMs` |
| statuses | array | Request count per HTTP status, as `status` and `hits` |
| series | array | Requests and errors per time bucket, as `bucket`, `hits` and `errors`. Empty buckets are included with zeros. Buckets are hourly for windows up to 72 hours and daily above |
| routes | array | The busiest routes, most requests first, limited by `routes` |
| routes[].route | string | Route name. `_unmatched` groups requests that matched no route |
| routes[].path | string | Route path |
| routes[].method | string | HTTP method |
| routes[].hits | integer | Requests in the window |
| routes[].share | number | Fraction of all requests, for example `0.1252` is 12.52% |
| routes[].clientErrors | integer | 4xx answers |
| routes[].serverErrors | integer | 5xx answers |
| routes[].throttled | integer | 429 answers |
| routes[].avgMs | integer | Average response time in milliseconds |

### Errors

| Status | Description |
|--------|-------------|
| 401 | Missing or invalid token |
| 403 | The user is not a super admin |

---

## List Callers

```http
GET /api/v1/admin/api-usage/actors
```

The callers in the window, with abuse flags. Flagged callers come first, then callers by request count.

### Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| Authorization | string | Yes | Bearer token (SUPER_ADMIN required) |

### Query Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| hours | integer | No | Window in hours, 1 to 2160 (default: 24) |
| type | string | No | Only one caller type: `api_key`, `oauth`, `user` or `ip` |
| flagged | boolean | No | `1` returns only callers with at least one flag (default: `0`) |
| limit | integer | No | Callers to return, 1 to 200 (default: 50) |

### Response

```json
{
  "data": [
    {
      "type": "api_key",
      "id": "3f6c2a1e-8b4d-4c7a-9e21-5d0a7b6c1f44",
      "channels": ["api_key"],
      "hits": 5200,
      "clientErrors": 130,
      "serverErrors": 0,
      "denied": 4,
      "throttled": 17,
      "avgMs": 58,
      "peakHourHits": 1450,
      "lastSeenAt": "2026-12-24T08:57:12+00:00",
      "lastIp": "203.0.113.7",
      "flags": ["rate_limited"],
      "label": "Accounting sync",
      "detail": "Key ending in 4f2a",
      "user": { "id": "a1b2c3d4-0000-4000-8000-000000000001", "email": "owner@example.com" },
      "organization": { "id": "a1b2c3d4-0000-4000-8000-000000000002", "name": "Example Org" },
      "revoked": false
    }
  ],
  "hours": 24,
  "type": null,
  "flagged": false,
  "limit": 50,
  "thresholds": {
    "authFailures": 20,
    "errorRate": 0.5,
    "errorRateMinHits": 50,
    "highVolumePerHour": 3000
  }
}
```

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| data[].type | string | `api_key`, `oauth`, `user` or `ip` |
| data[].id | string | UUID of the key, client or user. For `ip` it is the IP address |
| data[].channels | array | Channels the caller used |
| data[].hits | integer | Requests in the window |
| data[].clientErrors | integer | 4xx answers |
| data[].serverErrors | integer | 5xx answers |
| data[].denied | integer | 401 and 403 answers |
| data[].throttled | integer | 429 answers |
| data[].avgMs | integer | Average response time in milliseconds |
| data[].peakHourHits | integer | Requests in the busiest hour of the window |
| data[].lastSeenAt | string | ISO 8601 time of the last request |
| data[].lastIp | string\|null | IP address of the last request |
| data[].flags | array | Flags raised for this caller, see below. Empty when none |
| data[].label | string\|null | Key name, client name, user e-mail or IP address. `null` when the key, client or account was deleted since |
| data[].detail | string\|null | Extra description of the caller |
| data[].user | object\|null | Owner of the key or client, as `id` and `email` |
| data[].organization | object\|null | Organization of the key or client, as `id` and `name` |
| data[].revoked | boolean | `true` when the key or client is revoked |
| hours, type, flagged, limit | | The values used for this answer |
| thresholds | object | The limits the flags use, see below |

### Flags

| Flag | Raised when |
|------|-------------|
| `rate_limited` | The caller got at least one 429 answer |
| `auth_failures` | The caller got 20 or more 401 or 403 answers in the window |
| `error_rate` | The caller made at least 50 requests and half or more were answered 4xx or 5xx |
| `high_volume` | The caller made 3000 or more requests in one hour |

The answer returns the same limits in `thresholds`: `authFailures` (20), `errorRate` (0.5), `errorRateMinHits` (50) and `highVolumePerHour` (3000).

### Errors

| Status | Description |
|--------|-------------|
| 401 | Missing or invalid token |
| 403 | The user is not a super admin |

---

## Get Caller Usage

```http
GET /api/v1/admin/api-usage/actors/{type}/{id}
```

The routes one caller used, with its own time series. Works for every caller type: an API key, an OAuth client, a signed-in user or an anonymous IP address.

Routes of users and IP addresses are counted from version 2.7.99 on. For hours before that release their `routes` list covers fewer requests than `actor.hits`.

### Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| Authorization | string | Yes | Bearer token (SUPER_ADMIN required) |

### Path Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| type | string | Yes | `api_key`, `oauth`, `user` or `ip`, the `type` of a row from [List Callers](#list-callers) |
| id | string | Yes | The `id` of that row: a UUID, or the IPv4 or IPv6 address when `type` is `ip` |

### Query Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| hours | integer | No | Window in hours, 1 to 2160 (default: 24) |

### Response

```json
{
  "hours": 24,
  "from": "2026-12-24T09:00:00+00:00",
  "to": "2026-12-25T09:00:00+00:00",
  "actor": {
    "type": "ip",
    "id": "203.0.113.7",
    "hits": 240,
    "denied": 212,
    "flags": ["auth_failures", "error_rate"],
    "label": "203.0.113.7"
  },
  "series": [
    { "bucket": "2026-12-24T09:00:00+00:00", "hits": 40, "errors": 38 }
  ],
  "routes": [
    {
      "route": "jwt_auth",
      "path": "/api/auth",
      "method": "POST",
      "hits": 212,
      "share": 0.8833,
      "clientErrors": 212,
      "serverErrors": 0,
      "throttled": 0,
      "avgMs": 31
    }
  ]
}
```

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| hours, from, to | | Window used, as in [Get Route Usage](#get-route-usage) |
| actor | object | The same row [List Callers](#list-callers) returns for this caller (shortened in the example). All counts are zero when the caller made no request in the window |
| series | array | Requests and errors per time bucket, zero-filled. Hourly up to 72 hours, daily above |
| routes | array | The routes this caller used, with the same fields as in [Get Route Usage](#get-route-usage). `share` is the fraction of the caller's own requests |

### Errors

| Status | Description |
|--------|-------------|
| 400 | `id` does not fit `type`: not a UUID, or not an IP address for `ip` |
| 401 | Missing or invalid token |
| 403 | The user is not a super admin |

---

## Get Credential Usage

```http
GET /api/v1/admin/api-usage/credentials/{id}
```

The routes one API key or OAuth client called, with its own time series. Same answer as [Get Caller Usage](#get-caller-usage), for when only the credential id is known.

### Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| Authorization | string | Yes | Bearer token (SUPER_ADMIN required) |

### Path Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| id | string | Yes | UUID of an API key or OAuth client, the `id` of an `api_key` or `oauth` row from [List Callers](#list-callers) |

### Query Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| hours | integer | No | Window in hours, 1 to 2160 (default: 24) |

### Response

```json
{
  "hours": 24,
  "from": "2026-12-23T09:00:00+00:00",
  "to": "2026-12-24T09:00:00+00:00",
  "actor": {
    "type": "api_key",
    "id": "3f6c2a1e-8b4d-4c7a-9e21-5d0a7b6c1f44",
    "hits": 5200,
    "flags": ["rate_limited"],
    "label": "Accounting sync"
  },
  "series": [
    { "bucket": "2026-12-23T09:00:00+00:00", "hits": 210, "errors": 3 }
  ],
  "routes": [
    {
      "route": "api_v1_invoices_list",
      "path": "/api/v1/invoices",
      "method": "GET",
      "hits": 4100,
      "share": 0.7885,
      "clientErrors": 90,
      "serverErrors": 0,
      "throttled": 17,
      "avgMs": 55
    }
  ]
}
```

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| hours, from, to | | Window used, as in [Get Route Usage](#get-route-usage) |
| actor | object | The same row [List Callers](#list-callers) returns for this credential (shortened in the example) |
| series | array | Requests and errors per time bucket, zero-filled. Hourly up to 72 hours, daily above |
| routes | array | The routes this credential called, with the same fields as in [Get Route Usage](#get-route-usage) |

### Errors

| Status | Description |
|--------|-------------|
| 401 | Missing or invalid token |
| 403 | The user is not a super admin |
