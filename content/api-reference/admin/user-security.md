---
title: Admin User Security
description: Reset 2FA, revoke sessions and API tokens, send a password reset (SUPER_ADMIN only)
---

# Admin User Security

Actions that help a locked-out or compromised user. Requires `ROLE_SUPER_ADMIN`. Every action is written to the audit log with the admin, the target email and what changed. Find the ids with [Get User Details](/api-reference/admin/users).

Each route acts on one user. It answers `404` for an unknown user and `403` for another super admin. A super admin can act on their own account.

All routes take the same header:

| Name | Type | Required | Description |
|------|------|----------|-------------|
| Authorization | string | Yes | Bearer token (SUPER_ADMIN required) |

---

## Reset Two-Factor Authentication

```http
POST /api/v1/admin/users/{id}/reset-2fa
```

Removes the authenticator app (TOTP) and every backup code of the user. Passkeys are kept unless the body says otherwise. The password and the sessions that are open are not touched. After the reset the user can sign in with the password alone and set up 2FA again. Audit action: `admin.reset_2fa`.

### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| passkeys | boolean | No | `true` also deletes every passkey of the user. Default `false`. The body may be empty |

### Response

```json
{
  "twoFactorEnabled": false,
  "totpRemoved": true,
  "backupCodesRemoved": 8,
  "passkeysRemoved": 0,
  "passkeysRemaining": 1
}
```

| Field | Type | Description |
|-------|------|-------------|
| twoFactorEnabled | boolean | Always `false`. It refers to the authenticator app only. A user with a passkey left still has to use it, see `passkeysRemaining` |
| totpRemoved | boolean | Whether the user had an authenticator app |
| backupCodesRemoved | integer | Unused backup codes that were deleted |
| passkeysRemoved | integer | Passkeys deleted |
| passkeysRemaining | integer | Passkeys the user still has |

---

## Revoke Sessions

```http
POST /api/v1/admin/users/{id}/revoke-sessions
```

Deletes every refresh token of the user and raises the user's session version, so no device can renew its login and access tokens (JWT) already issued are refused at once. Only a token issued before session versions existed stays valid until it expires. API tokens and the password are not touched. Audit action: `admin.revoke_sessions`.

### Response

```json
{
  "refreshTokensRevoked": 3,
  "jwtTtlSeconds": 3600,
  "issuedJwtsValidUntil": "2026-12-10T10:00:00+00:00"
}
```

| Field | Type | Description |
|-------|------|-------------|
| refreshTokensRevoked | integer | Refresh tokens deleted |
| jwtTtlSeconds | integer | Lifetime of an access token |
| issuedJwtsValidUntil | string | The latest moment an access token without a session version can still work |

To lock an account out for good, combine this with deactivating the user (`POST /api/v1/admin/users/{id}/toggle-active`) and revoking the API tokens.

---

## Revoke an API Token

```http
POST /api/v1/admin/users/{id}/api-tokens/{tokenId}/revoke
```

Revokes one API token of the user. It has the same effect as the owner deleting the token and cannot be undone. Take `tokenId` from `apiTokens` in the user file. Audit action: `admin.revoke_api_token`.

### Response

```json
{
  "id": "66666666-6666-4666-8666-666666666666",
  "revokedAt": "2026-12-10T09:30:00+00:00",
  "alreadyRevoked": false
}
```

A token that was already revoked answers `200` with `alreadyRevoked: true` and the original `revokedAt`, and writes no audit row. A token that does not belong to the user answers `404`.

---

## Send a Password Reset

```http
POST /api/v1/admin/users/{id}/send-password-reset
```

Emails the user a password reset link, the same message as the public forgot-password form. The link is valid for 2 hours and replaces any unused link sent before. It does not change the password and does not end open sessions. Audit action: `admin.send_password_reset`.

### Response

```json
{
  "sent": true
}
```

The email is queued, so `sent` means queued, not delivered.

### Error Responses

| Status | Description |
|--------|-------------|
| 401 | Unauthorized, invalid authentication |
| 403 | Forbidden, requires SUPER_ADMIN role, or the target is another super admin |
| 404 | User not found, or API token not found for this user |
| 409 | Send password reset only: the user is inactive or deleted |
