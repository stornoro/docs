---
title: Submit Declaration
description: Queue a declaration for the Storno Agent to file with ANAF, with automatic retries on ANAF server errors
method: POST
endpoint: /api/v1/declarations/{uuid}/submit
---

# Submit Declaration

Queues a `draft`, `validated` or `error` declaration for filing. ANAF accepts declarations only with the taxpayer's qualified certificate, which stays on the user's computer, so Storno does not upload it from the server. The declaration moves to `queued`, and the [Storno Agent](/agent) with SPV monitoring enabled for the company files it on its next check, within about 15 minutes. The MCP tool `declarations_submit` calls this endpoint, so the same holds for AI assistants, the remote MCP server included.

After the agent's upload the declaration moves to `processing` with `anafUploadId` set, and a background check sets `accepted` or `rejected`. If ANAF fails on its side (Eroare tehnica bd01, HTTP 5xx, timeouts, "incercati mai tarziu"), the declaration goes back to `queued` and is retried after 15 minutes, 30 minutes, 1 hour, 2 hours, then every 4 hours: 8 retries over about a day. `submitAttempts` counts them, `nextAttemptAt` says when the next one is due and `errorMessage` carries ANAF's answer. After the last retry the status is `error`. A refusal on the merits (a validation rule, a wrong CUI) is not retried. The company's users are notified when the declaration is accepted, rejected or out of retries.

## Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `Authorization` | string | Yes | Bearer token for authentication |
| `X-Company` | string | Yes | Company UUID to scope the request |

## Path Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `uuid` | string | Yes | The UUID of the declaration to submit |

## Request

```bash {% title="cURL" %}
curl -X POST https://api.storno.ro/api/v1/declarations/a1b2c3d4-e5f6-7890-abcd-ef1234567890/submit \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "X-Company: company-uuid-here"
```

```javascript {% title="JavaScript" %}
const response = await fetch('https://api.storno.ro/api/v1/declarations/a1b2c3d4-e5f6-7890-abcd-ef1234567890/submit', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer YOUR_TOKEN',
    'X-Company': 'company-uuid-here'
  }
});

const data = await response.json();
```

## Response

Returns the declaration object.

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "type": "d300",
  "year": 2026,
  "month": 1,
  "periodType": "monthly",
  "status": "queued",
  "data": {
    "layout": "v2026",
    "rows": { "R9_1": 84034, "R9_2": 17647 },
    "warnings": []
  },
  "metadata": null,
  "anafUploadId": null,
  "submitAttempts": 0,
  "nextAttemptAt": "2026-12-12T15:30:00+02:00",
  "errorMessage": null,
  "submittedAt": null,
  "acceptedAt": null,
  "companyId": "company-uuid-here",
  "dosarId": null,
  "filing": {
    "queued": true,
    "agentListening": true,
    "agentLastSeenAt": "2026-12-12T15:24:10+02:00",
    "note": "ANAF accepta declaratii doar cu certificatul calificat, prin agentul Storno. ..."
  }
}
```

## Response fields

| Field | Type | Description |
|-------|------|-------------|
| `status` | string | `queued` |
| `submitAttempts` | integer | Automatic retries so far, `0` for a new filing |
| `nextAttemptAt` | string \| null | When the agent should file it next |
| `filing.agentListening` | boolean | An agent asked for this company's queue in the last hour. When `false`, start the agent and enable monitoring on the company's ANAF page |
| `filing.agentLastSeenAt` | string \| null | Last time an agent asked, within the last week |

The other fields are the ones described in [get declaration](/api-reference/declarations/get).

## Restrictions

- The declaration must be in `draft`, `validated` or `error` status
- Another declaration of the same type and period must not already be `queued`, `submitted` or `processing`

## Status after submission

1. `queued`: waiting for the agent, the first time or after an ANAF server error
2. `processing`: ANAF has the upload and `anafUploadId` is set
3. `accepted`: ANAF accepted the filing; the recipisa is stored when it could be downloaded
4. `rejected`: ANAF rejected the filing; `errorMessage` contains the reason
5. `error`: ANAF refused the upload, the certificate was not accepted, or every automatic retry failed

Read [GET /api/v1/declarations/{uuid}](/api-reference/declarations/get) to follow the status.

## For the agent

The agent's monitor calls `GET /api/v1/declarations/agent-queue` with the company in `X-Company` and an API key with `declaration.submit`. The answer lists the declarations due now: `{"declarations": [{"id", "type", "year", "month", "attempt"}]}`. For each it calls [prepare](/api-reference/declarations/agent) with `operation=submit`, files the signed PDF, and posts ANAF's answer to `POST /api/v1/declarations/{uuid}/agent-result` as `{"statusCode", "body"}`, or `{"error"}` when it got no answer. Storno decides between `processing`, another retry and `error`.

## Error Codes

Errors have the body `{"error": "message"}`.

| Status Code | Description |
|-------------|-------------|
| 400 | The declaration is not in `draft`, `validated` or `error` status, or a declaration of the same type and period is already queued or submitted |
| 401 | Missing or invalid authentication token |
| 403 | The caller lacks the `declaration.submit` permission |
| 404 | Declaration not found or it belongs to another company |
