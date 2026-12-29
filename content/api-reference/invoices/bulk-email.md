---
title: Bulk email invoices
description: Email several invoices at once, each to its client
method: POST
endpoint: /api/v1/invoices/bulk-email
---

# Bulk email invoices

Emails several invoices, each to the email address of its client. The emails are queued and sent in the background. Follow them with [bulk email status](/api-reference/invoices/bulk-email-status).

```
POST /api/v1/invoices/bulk-email
```

## Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `Authorization` | string | Yes | Bearer token for authentication |
| `X-Company` | string | Yes | Company UUID to scope the request |
| `Content-Type` | string | Yes | Must be `application/json` |

You need the same permission as for [emailing one invoice](/api-reference/invoices/email), checked for each invoice.

## Request body

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `ids` | string[] | Yes | 1 to 500 invoice UUIDs |
| `templateId` | string | No | UUID of one of the company's email templates |
| `subject` | string | No | Email subject |
| `body` | string | No | Email body |

Without a template, subject or body, the default text is used. [Template variables](/api-reference/invoices/email#template-variables) are replaced for each invoice.

## Request

```bash {% title="cURL" %}
curl -X POST https://api.storno.ro/api/v1/invoices/bulk-email \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "X-Company: 550e8400-e29b-41d4-a716-446655440000" \
  -H "Content-Type: application/json" \
  -d '{
    "ids": [
      "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "8d0f7780-8536-51ef-a55c-f18fd2a01bf8"
    ]
  }'
```

## Response

`202 Accepted` when at least one email was queued, `200 OK` when none was.

```json
{
  "batchId": "01960000-0000-7000-8000-00000000c001",
  "queued": 1,
  "errors": [
    {
      "id": "8d0f7780-8536-51ef-a55c-f18fd2a01bf8",
      "error": "The client has no email address.",
      "code": "EMAIL_NO_RECIPIENT"
    }
  ]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `batchId` | string \| null | Id of the batch, `null` when nothing was queued |
| `queued` | integer | Number of emails queued |
| `errors` | array | One entry per invoice that was not queued: `id`, `error` and, for some, `code` |

## Per-invoice error codes

| Code | Meaning |
|------|---------|
| `EMAIL_NO_RECIPIENT` | The client has no email address |
| `EMAIL_RECIPIENT_SUPPRESSED` | An earlier email to the address bounced because the mailbox does not exist. Correct the address on the client |
| `EMAIL_RECIPIENT_UNSUBSCRIBED` | The recipient unsubscribed from the company's emails |
| `EMAIL_RECIPIENT_NOT_CLIENT` | The recipient is not a client of the company |
| `EMAIL_CONTENT_BLOCKED` | Subject or body rejected by the abuse filter |
| `EMAIL_DAILY_LIMIT` | Daily cap of the organization reached |
| `EMAIL_SENDING_PAUSED` | The organization's document emails are paused |
| `PLAN_LIMIT` | Email sending is not available for the organization |

`EMAIL_DAILY_LIMIT`, `EMAIL_SENDING_PAUSED` and `PLAN_LIMIT` hold for the whole organization, so every later invoice in the list gets the same error. See [sending limits](/api-reference/invoices/email#sending-limits).

Some entries have no `code`, for example an invoice that is not found, is not outgoing, or is `draft` or `cancelled`.

## Error codes

| Code | Description |
|------|-------------|
| `400` | `ids` is empty or has more than 500 entries, or the template is unknown |
| `401` | Missing or invalid authentication token |

## Related endpoints

- [Bulk email status](/api-reference/invoices/bulk-email-status) - Follow the batch
- [Email invoice](/api-reference/invoices/email) - Send one invoice
