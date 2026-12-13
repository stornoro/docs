---
title: Admin User Management
description: List, inspect, export and impersonate users (SUPER_ADMIN only)
---

# Admin User Management

Manage user accounts with administrative privileges. These endpoints are restricted to SUPER_ADMIN users.

---

## List All Users

```http
GET /api/v1/admin/users
```

Get a paginated, filterable list of all users on the platform. Newest first unless `sort` says otherwise.

### Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| Authorization | string | Yes | Bearer token (SUPER_ADMIN required) |

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 10, max: 20, larger values are clamped) |
| search | string | No | Partial match on email, first name or last name |
| active | string | No | `1` for active accounts, `0` for deactivated ones |
| verified | string | No | `1` for accounts with a verified email, `0` for unverified ones |
| role | string | No | `super_admin` lists only super admins. No other value is accepted |
| sort | string | No | `createdAt` (default), `lastConnectedAt` or `email` |
| order | string | No | `desc` (default) or `asc` |

An invalid `active`, `verified`, `role`, `sort` or `order` answers `400` with the allowed values. The same filters apply to the [export](#export-users).

### Response

```json
{
  "data": [
    {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "email": "john.doe@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "fullName": "John Doe",
      "phone": null,
      "roles": ["ROLE_USER"],
      "active": true,
      "emailVerified": true,
      "lastConnectedAt": "2026-02-16T09:00:00+00:00",
      "createdAt": "2026-01-15T10:00:00+00:00",
      "organizations": [
        {
          "id": "22222222-2222-4222-8222-222222222222",
          "name": "Example SRL",
          "plan": "starter",
          "role": "owner"
        }
      ]
    }
  ],
  "total": 1523,
  "page": 1,
  "limit": 10
}
```

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| id | string | User UUID |
| email | string | User email address |
| firstName | string | First name |
| lastName | string | Last name |
| fullName | string | First and last name |
| phone | string\|null | Phone number |
| roles | array | System roles, for example `ROLE_USER` or `ROLE_SUPER_ADMIN` |
| active | boolean | Account active status |
| emailVerified | boolean | Email verification status |
| lastConnectedAt | string\|null | Last login timestamp |
| createdAt | string | Registration timestamp |
| organizations | array | Organizations the user belongs to: `id`, `name`, `plan` (stored plan) and the user's `role` in it |

---

## Get User Details

```http
GET /api/v1/admin/users/{id}
```

Get the full file of one user, for support and for a compromised account. It never returns passwords, secrets, token values or backup codes.

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| id | string | User UUID |

### Response

The fields of the list row (without `organizations`), plus the following. Lists are empty arrays when the user has none.

```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "email": "user@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "fullName": "John Doe",
  "phone": null,
  "roles": ["ROLE_USER"],
  "active": true,
  "emailVerified": true,
  "lastConnectedAt": "2026-12-09T09:00:00+00:00",
  "createdAt": "2026-01-15T10:00:00+00:00",
  "locale": "ro",
  "timezone": "Europe/Bucharest",
  "deletedAt": null,
  "organizations": [
    {
      "id": "22222222-2222-4222-8222-222222222222",
      "name": "Example SRL",
      "plan": "starter",
      "role": "owner",
      "membershipActive": true,
      "organizationActive": true,
      "subscriptionStatus": "active",
      "trialEndsAt": null,
      "joinedAt": "2026-01-15T10:00:00+00:00"
    }
  ],
  "companies": [
    {
      "id": "11111111-1111-4111-8111-111111111111",
      "name": "Example SRL",
      "cif": "12345678",
      "organizationId": "22222222-2222-4222-8222-222222222222"
    }
  ],
  "security": {
    "twoFactorEnabled": true,
    "totpCreatedAt": "2026-03-01T10:00:00+00:00",
    "totpLastUsedAt": "2026-12-09T09:00:00+00:00",
    "backupCodesRemaining": 8,
    "passkeyCount": 1,
    "passkeys": [
      {
        "id": "77777777-7777-4777-8777-777777777777",
        "name": "Example passkey",
        "createdAt": "2026-04-01T10:00:00+00:00",
        "lastUsedAt": null
      }
    ],
    "signInMethods": ["password", "passkey"]
  },
  "devices": [
    {
      "id": "88888888-8888-4888-8888-888888888888",
      "platform": "ios",
      "createdAt": "2026-05-01T10:00:00+00:00",
      "lastSeenAt": "2026-12-09T09:00:00+00:00",
      "hasPushToken": true
    }
  ],
  "apiTokens": [
    {
      "id": "66666666-6666-4666-8666-666666666666",
      "name": "Example token",
      "tokenPrefix": "af_ab12",
      "scopes": ["invoice.view"],
      "organizationId": "22222222-2222-4222-8222-222222222222",
      "createdAt": "2026-06-01T10:00:00+00:00",
      "lastUsedAt": "2026-12-08T10:00:00+00:00",
      "expiresAt": null,
      "revokedAt": null
    }
  ],
  "oauthClients": [
    {
      "id": "99999999-9999-4999-8999-999999999999",
      "name": "Example app",
      "clientId": "example-client-id",
      "clientType": "confidential",
      "scopes": ["invoice.view"],
      "organizationId": "22222222-2222-4222-8222-222222222222",
      "createdByThisUser": true,
      "isActive": true,
      "createdAt": "2026-07-01T10:00:00+00:00",
      "revokedAt": null
    }
  ],
  "activeRefreshTokens": 2,
  "anafTokens": [
    {
      "id": "33333333-3333-4333-8333-333333333333",
      "label": "Example token",
      "createdAt": "2026-08-01T10:00:00+00:00",
      "expireAt": "2027-02-01T10:00:00+00:00",
      "lastUsedAt": "2026-12-09T05:00:00+00:00",
      "expired": false,
      "exclusive": false,
      "validatedCifs": [12345678]
    }
  ],
  "recentLogins": [
    { "at": "2026-12-09T09:00:00+00:00", "ipAddress": "203.0.113.10", "device": "Example device" }
  ],
  "recentAuditLogs": [
    {
      "id": "01a09fd8-aa08-711d-9637-841aa6cb4ad6",
      "action": "update",
      "entityType": "Invoice",
      "entityId": "01a09fd8-aa21-7f37-9a7c-214064fa82cc",
      "changes": { "status": { "old": "draft", "new": "issued" } },
      "ipAddress": "203.0.113.10",
      "userAgent": "Mozilla/5.0 ...",
      "source": { "kind": "mcp", "detail": "Claude" },
      "createdAt": "2026-12-09T09:05:00+00:00"
    }
  ],
  "jwtTtlSeconds": 3600
}
```

| Field | Type | Description |
|-------|------|-------------|
| deletedAt | string\|null | Set when the user was deleted |
| organizations | array | Every membership, oldest first, with the organization's stored plan, subscription status and trial end |
| companies | array | Companies of those organizations that are not deleted |
| security.twoFactorEnabled | boolean | `true` when the user has a verified authenticator app. A passkey is listed apart |
| security.signInMethods | array | `password`, `google`, `apple`, `microsoft` and `passkey`, those that apply |
| devices | array | Registered mobile devices. `hasPushToken` tells whether a push token is stored, the token itself is not returned |
| apiTokens | array | All API tokens, revoked ones included. Only the `tokenPrefix` is returned. Use [Revoke an API token](/api-reference/admin/user-security) with the `id` |
| oauthClients | array | OAuth apps created by the user or belonging to one of the user's organizations |
| activeRefreshTokens | integer | Refresh tokens that have not expired. Each is a device that can still renew its login |
| anafTokens | array | ANAF tokens of the user, without token values |
| recentLogins | array | The last 20 logins |
| recentAuditLogs | array | The last 20 audit rows with this user as actor, with `changes` as stored and a `source` that says where the change came from (web, iOS or Android app, AI over MCP with the client name, OAuth app, API key, system). See [audit logs](/api-reference/admin/audit-logs) |
| jwtTtlSeconds | integer | Lifetime of an access token. After [revoking sessions](/api-reference/admin/user-security), an already issued access token still works for up to this long |

---

## Export Users

```http
GET /api/v1/admin/users/export
```

Download the users as a CSV file named `users-YYYY-MM-DD.csv`. It takes the same `search`, `active`, `verified`, `role`, `sort` and `order` parameters as the list and returns every matching user, not one page. Text cells that start with a formula character are neutralized.

Columns: `id`, `email`, `firstName`, `lastName`, `phone`, `role` (`user` or `super_admin`), `active` (`1` or `0`), `emailVerified` (`1` or `0`), `createdAt`, `lastConnectedAt`, `organizations`, `plans`, `organizationRoles`. The last three hold one value per organization, separated by `; ` and in the same order.

An invalid parameter answers `400`.

---

## Toggle User Active Status

```http
POST /api/v1/admin/users/{id}/toggle-active
```

Switch a user's `active` flag. An active user becomes inactive and the other way round.

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| id | string | User UUID |

### Response

```json
{
  "active": false,
  "message": "User deactivated."
}
```

`message` is `User activated.` when the user is now active.

---

## Verify User Email

```http
POST /api/v1/admin/users/{id}/verify-email
```

Mark a user's email address as verified.

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| id | string | User UUID |

### Response

```json
{
  "message": "Email verified."
}
```

---

## Resend Confirmation Email

```http
POST /api/v1/admin/users/{id}/resend-confirmation
```

Queue the email confirmation message again.

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| id | string | User UUID |

### Response

```json
{
  "message": "Confirmation email sent."
}
```

---

## Impersonate a User

```http
POST /api/v1/admin/users/{id}/impersonate
```

Returns a token that acts as the target user, to reproduce a problem the way the customer sees it. Not allowed on yourself (`400`) or on another super admin (`403`).

### Response

```json
{
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOi...",
  "user": { "id": "123e4567-e89b-12d3-a456-426614174000", "email": "user@example.com" }
}
```

`user` has the fields of a list row without `organizations`. The token carries an `impersonator` claim with the admin's id.

```http
POST /api/v1/admin/impersonation/stop
```

Call it with the impersonation token itself, not the admin token. It records the end of the session and answers `{ "stopped": true, "adminId": "...", "targetId": "..." }`. The token cannot be revoked, so the client must drop it and go back to the admin token. A token that is not an impersonation token gets `403`.

Both calls are audit-logged: the start as action `impersonate`, the stop as `impersonate_stop`, each with the admin id, the admin email and the target email. Rows the audit log writes while an impersonation token is in use carry `changes._impersonatedBy` with the admin's id, so a change made during support can be told from one the customer made. See [Audit Log](/api-reference/admin/audit-logs).

### Error Responses

| Status | Description |
|--------|-------------|
| 400 | Resend only: the email is already verified. List and export: invalid parameter. Impersonate: target is yourself |
| 401 | Unauthorized, invalid authentication |
| 403 | Forbidden, requires SUPER_ADMIN role. Impersonate: the target is another super admin |
| 404 | User not found |
