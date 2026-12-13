---
title: Admin Audit Log
description: Browse platform-wide audit log entries with filters and exclusions (SUPER_ADMIN only)
---

# Admin Audit Log

Every create, update, delete and impersonate action on the platform is recorded in the audit log with the acting user, IP address and the changed fields. This endpoint lists those entries across all organizations. Requires `ROLE_SUPER_ADMIN`.

---

## List Audit Log Entries

```http
GET /api/v1/admin/audit-logs
```

### Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| Authorization | string | Yes | Bearer token (SUPER_ADMIN required) |

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 10, max: 20, larger values are clamped) |
| search | string | No | Partial match on entity type, entity id or user email |
| action | string | No | `create`, `update`, `delete` or `impersonate`. Admin actions are also stored and can be filtered: `impersonate_stop`, `admin.reset_2fa`, `admin.revoke_sessions`, `admin.revoke_api_token`, `admin.send_password_reset` and `admin.update_organization` |
| entityType | string | No | Entity short name, e.g. `Invoice`, `Client`, `Company`, `User` |
| exclude | string | No | Comma-separated user emails to hide. Add the keyword `system` to also hide rows without a user (workers, webhooks, CLI). Example: `contact@example.com,system` |

Entries are ordered newest first. Rows without a user are automated actions (queue workers, webhooks, CLI commands); the `userAgent` field tells them apart (`system:worker`, `system:cli:<command>`, `system:webhook:<provider>`).

Every entry has a `source`: `kind` is one of `web`, `ios`, `android`, `mcp` (an AI assistant through the MCP server), `oauth` (another OAuth app), `api_key`, `stripe_app`, `system` or `unknown`, and `detail` names the OAuth client or the API key when there is one, for example `{ "kind": "mcp", "detail": "Claude" }`. Since 2.7.77 it comes from how the request was authenticated. Older entries are classified from their user agent, so they never carry a `detail`.

### Response

```json
{
  "data": [
    {
      "id": "01a09fd8-aa08-711d-9637-841aa6cb4ad6",
      "action": "update",
      "entityType": "Invoice",
      "entityId": "01a09fd8-aa21-7f37-9a7c-214064fa82cc",
      "changes": { "status": { "old": "draft", "new": "issued" } },
      "ipAddress": "203.0.113.10",
      "userAgent": "Mozilla/5.0 ...",
      "source": { "kind": "web", "detail": null },
      "user": { "id": "019d7dfe-ce72-7a04-8718-a7efe6492b42", "email": "user@example.com", "fullName": "Example User" },
      "createdAt": "2026-09-14T15:16:11+03:00"
    }
  ],
  "total": 362587,
  "page": 1,
  "limit": 10
}
```

### Example

Hide your own account and automated actions, show only invoice changes:

```bash
curl "https://api.storno.ro/api/v1/admin/audit-logs?entityType=Invoice&exclude=contact@example.com,system" \
  -H "Authorization: Bearer $TOKEN"
```
