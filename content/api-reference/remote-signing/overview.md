---
title: Remote signing
description: Sign a PDF from the phone or another computer, on your own computer where the Storno agent runs and the signing token is plugged in
method: GET
endpoint: /api/v1/remote-signing/agents
---

# Remote signing

A person leaves the signing token plugged into their computer, where the [Storno agent](/agent) runs, and signs PDF documents from the mobile app or from a browser on another computer. The document is signed on that computer, by that certificate. The server relays the request and keeps the record.

Available on paid plans. Needs agent 1.11.0 or newer.

## What protects the signature

- **The PIN is asked every time.** The agent does not use a PIN remembered on the computer for a remote request.
- **The server cannot read the PIN.** The device seals it for the agent's public key (NaCl box, Curve25519). The sealed message also names the request and the SHA-256 of every document the person confirmed, so the agent refuses a document that was swapped on the way.
- **A request lives 3 minutes** and is handed to the agent once. After it ends, the sealed PIN and the uploaded files are deleted. Signed copies are kept 30 days for download.
- **Wrong PINs block the feature before they block the token.** One wrong PIN ends the request. Two in a row lock remote signing until someone unlocks it at the computer.
- **Switching on happens at the computer.** Only the web app open on the computer that runs the agent can register it, and it can be switched off from there or disconnected from any device.
- **API keys and OAuth tokens cannot send requests.** They can read the state with the `settings.view` scope, nothing more.
- **Every request is written to the audit log** with the documents' hashes, the outcome, the IP address and the device.

Only the person who registered a computer can send requests to it. Certificates that need no PIN are refused.

## Read the state

```http
GET /api/v1/remote-signing/agents
```

```json
{
  "available": true,
  "ttlSeconds": 180,
  "maxDocuments": 10,
  "maxFileBytes": 15728640,
  "data": [
    {
      "id": "0193f0c2-7a10-7c3e-9b1d-5f2a6c0e4d11",
      "name": "Birou-Mac",
      "platform": "darwin",
      "version": "1.11.0",
      "publicKey": "q0l3mW8mGm0mQm1a0bq7i1mUuS0Jm3oZrV8w2Jr4b1k=",
      "online": true,
      "locked": false,
      "tokenPresent": true,
      "certificates": [
        { "id": "4f1c9a7e", "subject": "CN=Ana Exemplu", "issuer": "CN=Example Qualified CA", "notAfter": "2028-03-01T00:00:00Z", "kind": "token" }
      ],
      "lastSeenAt": "2026-12-17T10:15:02+00:00",
      "createdAt": "2026-12-10T08:00:00+00:00"
    }
  ]
}
```

`available` is `false` on the free plan. `online` turns `false` about 20 seconds after the computer stops answering.

| Method | Endpoint | What it does |
|---|---|---|
| `GET` | `/api/v1/remote-signing/requests` | The user's last 20 requests |
| `GET` | `/api/v1/remote-signing/requests/{id}` | One request |

Both are also MCP tools: `remote_signing_agents`, `remote_signing_requests`, `remote_signing_request_get`.

## Endpoints for the Storno apps

These need a signed-in session and are used by the web and mobile apps.

| Method | Endpoint | What it does |
|---|---|---|
| `POST` | `/api/v1/remote-signing/agents` | Register the agent of this computer. Returns its API key once |
| `DELETE` | `/api/v1/remote-signing/agents/{id}` | Disconnect a computer. Its key stops working, waiting requests are cancelled |
| `POST` | `/api/v1/remote-signing/requests` | Send a request: multipart with `id`, `agentId`, `certificateId`, `sealed`, `visible`, `placement`, `files[]` |
| `POST` | `/api/v1/remote-signing/requests/{id}/cancel` | Withdraw a request the computer has not taken yet |
| `GET` | `/api/v1/remote-signing/requests/{id}/documents/{documentId}/download` | The signed PDF |

A request takes 1 to 10 PDF files of at most 15 MB each.

### Request states

| State | Meaning |
|---|---|
| `pending` | Waiting for the computer |
| `claimed` | The computer took it and is signing |
| `signed` | Every document was signed and uploaded |
| `failed` | Not signed. `failure` says why |
| `expired` | The computer did not take it within 3 minutes |
| `cancelled` | Withdrawn by the person, or the computer was disconnected |

`failure` is one of `wrong-pin`, `locked`, `expired`, `envelope`, `mismatch`, `certificate-missing`, `certificate-unsupported`, `download`, `too-large`, `signing`, `upload`, `agent-silent`.

### Errors when sending a request

| Status | `code` | Cause |
|---|---|---|
| 402 | `PLAN_LIMIT` | Free plan |
| 403 | `SESSION_REQUIRED` | Sent with an API key or OAuth token |
| 409 | `AGENT_OFFLINE` | The computer is not answering |
| 409 | `AGENT_LOCKED` | Locked after wrong PINs |
| 409 | `CERTIFICATE_UNAVAILABLE` | The token is not plugged in |
| 409 | `DUPLICATE_REQUEST` | The `id` was used before |
| 413 | `FILE_TOO_LARGE` | A file is over 15 MB |
| 422 | `FILE_TYPE` | A file is not a PDF |
| 429 | `TOO_MANY_REQUESTS` | Three requests are already waiting |
