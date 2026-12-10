---
title: Admin Instance Telemetry
description: List the self-hosted instances that report to the platform (SUPER_ADMIN only)
---

# Admin Instance Telemetry

Read the anonymous daily reports sent by self-hosted instances. Requires `ROLE_SUPER_ADMIN`. Instances report through [Instance Telemetry Report](/api-reference/system/telemetry-instances). What they send is described in [Telemetry](/getting-started/telemetry#self-hosted-instances).

An empty result is normal until the first instances have reported. The summary numbers, the version and edition breakdowns and `events30d` count established instances only. Numbers from unverified instances are indicative.

---

## List Instances

```http
GET /api/v1/admin/telemetry/instances
```

### Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| Authorization | string | Yes | Bearer token (SUPER_ADMIN required) |

### Response

```json
{
  "summary": {
    "total": 12,
    "established": 7,
    "verified": 2,
    "new": 5,
    "active7d": 6,
    "active30d": 7,
    "byVersion": [
      { "version": "2.7.68", "count": 8 },
      { "version": "2.7.67", "count": 4 }
    ],
    "byEdition": [
      { "edition": "community", "count": 10 },
      { "edition": "licensed", "count": 2 }
    ]
  },
  "instances": [
    {
      "instanceId": "00000000-0000-4000-8000-000000000000",
      "edition": "community",
      "version": "2.7.68",
      "phpVersion": "8.2",
      "firstSeenAt": "2026-12-10T03:17:08+00:00",
      "lastSeenAt": "2026-12-12T03:17:11+00:00",
      "verified": false,
      "daysReported": 3,
      "established": true,
      "counts": {
        "organizations": 1,
        "users": 3,
        "companies": 2,
        "invoicesThisMonth": 41
      }
    }
  ],
  "events30d": [
    { "event": "invoice.created", "count": 640 }
  ]
}
```

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| summary.total | integer | Instances that ever reported |
| summary.established | integer | Instances that reported on at least 3 different days in the last 90 |
| summary.verified | integer | Instances whose report carries a valid license signature |
| summary.new | integer | `total` minus `established` |
| summary.active7d | integer | Established instances that reported in the last 7 days |
| summary.active30d | integer | Established instances that reported in the last 30 days |
| summary.byVersion | array | Established instance count per version, as `version` and `count` |
| summary.byEdition | array | Established instance count per edition (`community` or `licensed`), as `edition` and `count` |
| instances | array | One row per instance, with the latest report |
| instances[].instanceId | string | Random UUID the instance made for itself. It does not identify a host or a customer |
| instances[].edition | string | `community` or `licensed` |
| instances[].version | string | Storno.ro version of the last report |
| instances[].phpVersion | string | PHP version of the last report |
| instances[].firstSeenAt | string | ISO 8601 time of the first report |
| instances[].lastSeenAt | string | ISO 8601 time of the last report |
| instances[].verified | boolean | `true` when the report was signed with a valid license. The platform stores only this flag, not which license |
| instances[].daysReported | integer | Number of different days the instance reported on in the last 90 |
| instances[].established | boolean | `true` when `daysReported` is at least 3 |
| instances[].counts | object | `organizations`, `users`, `companies` and `invoicesThisMonth` from the last report |
| events30d | array | Usage events reported in the last 30 days, summed over established instances, as `event` and `count` |

### Errors

| Status | Description |
|--------|-------------|
| 401 | Missing or invalid token |
| 403 | The user is not a super admin |
