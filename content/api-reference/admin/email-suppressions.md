---
title: Admin Email Suppressions
description: List, add and remove addresses that get no more document emails (SUPER_ADMIN only)
---

# Admin Email Suppressions

The addresses Storno no longer sends document emails to. An address lands here when an email to it bounces because the mailbox does not exist, or when an administrator adds it. Sends to it answer `EMAIL_RECIPIENT_SUPPRESSED`. These endpoints require `ROLE_SUPER_ADMIN`.

---

## List suppressions

```http
GET /api/v1/admin/email-suppressions
```

### Query parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (max: 100) |
| search | string | No | Search by email address |

### Response

```json
{
  "data": [
    {
      "id": "01960000-0000-7000-8000-00000000a001",
      "email": "old.address@example.com",
      "reason": "hard_bounce",
      "detail": null,
      "emailLogId": "01960000-0000-7000-8000-00000000b001",
      "createdAt": "2026-12-01T09:00:00+00:00"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 50
}
```

| Field | Type | Description |
|-------|------|-------------|
| id | string | Suppression UUID |
| email | string | The blocked address |
| reason | string | `hard_bounce` or `manual` |
| detail | string\|null | Note on the suppression |
| emailLogId | string\|null | The email log entry behind it |
| createdAt | string | ISO 8601 timestamp |

---

## Add an address

```http
POST /api/v1/admin/email-suppressions
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| email | string | Yes | Address to block |
| detail | string | No | Why it is blocked |

```bash
curl -X POST https://api.storno.ro/api/v1/admin/email-suppressions \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "email": "old.address@example.com", "detail": "Mailbox closed" }'
```

Answers `201` with the new row, with reason `manual`. When the address is already listed, it answers `200` with the existing row. An invalid address answers `400`.

---

## Remove an address

```http
DELETE /api/v1/admin/email-suppressions/{id}
```

Answers `204`. Document emails can be sent to the address again. An unknown `id` answers `404`.

---

## Error codes

| Status | Description |
|--------|-------------|
| 400 | Invalid email address |
| 401 | Unauthorized |
| 403 | Requires ROLE_SUPER_ADMIN |
| 404 | Suppression not found |
