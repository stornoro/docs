---
title: JWT License Status
description: Check whether the license key behind a JWT license is still active.
method: POST
endpoint: /api/v1/licensing/jwt-status
---

# JWT License Status

Tells a self-hosted instance whether the license key a JWT license was issued from is still active. The instance calls it during `app:license:sync`, every 6 hours. A revoked key moves the instance to the Starter plan limits.

Every JWT carries the id of its license key in the `jti` claim. The server checks the JWT signature against its own signing key, reads `jti` and looks up the key. The answer holds one boolean and nothing about the plan or the organization.

**No authentication required.** The JWT in the body is the credential.

## Request

### Body Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `token` | string | Yes | The JWT license, as set in `LICENSE_KEY` |

### Example Request

{% tabs %}
{% tab label="cURL" %}
```bash
curl -X POST https://app.storno.ro/api/v1/licensing/jwt-status \
  -H "Content-Type: application/json" \
  -d '{ "token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdG9ybm8ucm8i...signature" }'
```
{% /tab %}
{% tab label="JavaScript" %}
```js
const response = await fetch('https://app.storno.ro/api/v1/licensing/jwt-status', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ token: process.env.LICENSE_KEY }),
});

const { active } = await response.json();
```
{% /tab %}
{% tab label="PHP" %}
```php
$client = new \GuzzleHttp\Client();

$response = $client->post('https://app.storno.ro/api/v1/licensing/jwt-status', [
    'json' => ['token' => getenv('LICENSE_KEY')],
]);

$active = json_decode($response->getBody(), true)['active'];
```
{% /tab %}
{% /tabs %}

## Response

### Success Response (200 OK)

```json
{
  "active": true
}
```

| Field | Type | Description |
|-------|------|-------------|
| `active` | boolean | `true` while the license key behind the JWT and its organization are both active |

`active` is `false` when the key was revoked, when no key has the id in `jti`, when the organization is inactive, when the signature does not match this server's signing key, and when the JWT has no `jti` claim. All of these get the same answer.

An active answer also updates the key's last validation time on the **License keys** page.

## Error Codes

| Code | Description |
|------|-------------|
| `400` | `token` is missing |
| `429` | More than 10 requests per hour from one IP address |
| `503` | The server has no signing key configured and cannot check the JWT |

### Error Response Examples

**Missing token (400)**

```json
{
  "error": "token is required"
}
```

**Rate limited (429)**

```json
{
  "error": "Too many requests."
}
```

## How the instance uses the answer

- `{"active": false}` moves the instance to the Starter plan limits. The instance stores the revocation in its database, so a restart does not bring the plan back
- `{"active": true}` keeps the plan from the JWT claims
- Any other outcome (timeout, `429`, `5xx`, an unexpected body) keeps the plan from the JWT claims and logs a warning. A JWT works offline, so an unreachable server never takes the plan away
- A JWT without `jti` was issued before this check existed. The instance does not call this endpoint for it and keeps validating it offline until it expires
- Only `app:license:sync` calls this endpoint. Web requests and workers read the stored result and make no network call
