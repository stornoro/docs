---
title: Bulk email status
description: Follow the emails of a bulk send
method: GET
endpoint: /api/v1/invoices/bulk-email/{batchId}
---

# Bulk email status

Counts the emails of a [bulk send](/api-reference/invoices/bulk-email) by outcome and lists the ones that failed or bounced.

```
GET /api/v1/invoices/bulk-email/{batchId}
```

## Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `Authorization` | string | Yes | Bearer token for authentication |
| `X-Company` | string | Yes | Company UUID to scope the request |

## Path parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `batchId` | string | Yes | `batchId` from the bulk email response |

## Request

```bash {% title="cURL" %}
curl https://api.storno.ro/api/v1/invoices/bulk-email/01960000-0000-7000-8000-00000000c001 \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "X-Company: 550e8400-e29b-41d4-a716-446655440000"
```

## Response

```json
{
  "batchId": "01960000-0000-7000-8000-00000000c001",
  "total": 3,
  "queued": 0,
  "sent": 2,
  "delivered": 1,
  "bounced": 1,
  "failed": 0,
  "done": true,
  "failures": [
    {
      "invoiceId": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "invoiceNumber": "FAC-2024-001",
      "to": "billing@example.com",
      "status": "bounced",
      "error": null
    }
  ]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `total` | integer | Emails in the batch |
| `queued` | integer | Still waiting to be sent |
| `sent` | integer | Sent, including those delivered |
| `delivered` | integer | Confirmed as delivered |
| `bounced` | integer | Bounced |
| `failed` | integer | Could not be sent |
| `done` | boolean | `true` when `queued` is 0 |
| `failures` | array | The first 100 emails with status `failed` or `bounced`: `invoiceId`, `invoiceNumber`, `to`, `status`, `error` |

`done` means the queue is empty for this batch. Delivery and bounce events can still arrive afterwards.

## Error codes

| Code | Description |
|------|-------------|
| `401` | Missing or invalid authentication token |
| `403` | No permission to view the invoices |
| `404` | Batch not found |

## Related endpoints

- [Bulk email invoices](/api-reference/invoices/bulk-email) - Start a batch
- [Email history](/api-reference/invoices/email-history) - Emails of one invoice
