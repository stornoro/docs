---
title: List recurring invoices
description: Retrieve a paginated list of recurring invoices with optional filtering.
---

# List recurring invoices

Retrieves a paginated list of recurring invoices for the company, newest first.

```http
GET /api/v1/recurring-invoices
```

## Request

### Headers

| Header | Type | Required | Description |
|--------|------|----------|-------------|
| `Authorization` | string | Yes | Bearer token for authentication |
| `X-Company` | string | Conditional | UUID of the company. Optional when the organization has one company. `?company=` is accepted too |

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page` | integer | No | Page number (default: 1) |
| `limit` | integer | No | Items per page (default: 10, values above 20 are reduced to 20) |
| `search` | string | No | Words in any order, matched against the reference and the client's name, CUI, CNP and VAT code. See [how text is matched](/api-reference/search/overview#how-text-is-matched) |
| `isActive` | boolean | No | Filter by active status (`true` or `false`) |
| `frequency` | string | No | One of `once`, `weekly`, `monthly`, `bimonthly`, `quarterly`, `semi_annually`, `yearly` |
| `due` | string | No | `soon` for active templates whose next issue date falls between today and 7 days from today (and before any `stopDate`). `past` for active templates whose next issue date is before today |
| `failed` | boolean | No | `1` for templates whose latest attempt to issue failed |
| `withSummary` | boolean | No | `1` adds `summary` and `counts` to the response (see below) |

## Response

### Response Schema

| Field | Type | Description |
|-------|------|-------------|
| `data` | array | Recurring invoice objects |
| `total` | integer | Number of matching recurring invoices |
| `page` | integer | Current page number |
| `limit` | integer | Items per page |
| `summary` | object | Only with `withSummary=1`. See [Summary and counts](#summary-and-counts) |
| `counts` | object | Only with `withSummary=1`. See [Summary and counts](#summary-and-counts) |

Rows are ordered newest first; templates created in the same second are ordered by id. There is no page count; stop when `page * limit` reaches `total`.

### Recurring Invoice Object

Decimal amounts are strings and dates are ISO 8601 date-times. A list item has `id`, not `uuid`, and carries these fields:

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Recurring invoice UUID |
| `client` | object \| null | Embedded client with `id`, `name`, `cui` and `country` |
| `clientName` | string \| null | Client name |
| `reference` | string \| null | Human-readable reference |
| `isActive` | boolean | Whether generation is enabled |
| `documentType` | string | `invoice`, `credit_note` or `proforma` |
| `currency` | string | ISO 4217 currency code |
| `invoiceTypeCode` | string \| null | Invoice type copied to generated invoices |
| `frequency` | string | Generation frequency |
| `frequencyDay` | integer | Day of the week (weekly) or of the month |
| `nextIssuanceDate` | string \| null | Date of the next issuance |
| `lastIssuedAt` | string \| null | When the last document was generated |
| `lastInvoiceNumber` | string \| null | Number of the last generated document |
| `lastInvoiceId` | string \| null | Id of the last generated document |
| `lastDocumentType` | string \| null | `invoice` or `proforma` |
| `lastFailedAt` | string \| null | When the latest attempt to issue failed, scheduled or from [Issue now](/api-reference/recurring-invoices/issue-now). Null once an issue succeeds again |
| `lastFailureReason` | string \| null | Why it failed, at most 255 characters. Database and network errors read as a fixed sentence |
| `balance` | string \| null | Running balance |
| `balanceStep` | string \| null | Expression deducted per issuance |
| `subtotal`, `vatTotal`, `total` | string | Template totals |
| `estimatedSubtotal`, `estimatedVatTotal`, `estimatedTotal` | string | Totals with reference-currency lines converted at today's rate |

The other fields (notes, payment terms, due date, auto-email, penalties, `stopDate`, `frequencyMonth` and `lines`) are returned by [Get recurring invoice](/api-reference/recurring-invoices/get).

## Example Request

```bash
curl -X GET 'https://api.storno.ro/api/v1/recurring-invoices?page=1&limit=10&isActive=true' \
  -H 'Authorization: Bearer YOUR_TOKEN' \
  -H 'X-Company: company-uuid'
```

## Example Response

```json
{
  "data": [
    {
      "id": "rec-inv-uuid-1",
      "client": {
        "id": "client-uuid-1",
        "name": "Acme Corporation SRL",
        "cui": "12345678",
        "country": "RO"
      },
      "clientName": "Acme Corporation SRL",
      "reference": "MONTHLY-001",
      "isActive": true,
      "documentType": "invoice",
      "currency": "RON",
      "invoiceTypeCode": null,
      "frequency": "monthly",
      "frequencyDay": 1,
      "nextIssuanceDate": "2026-03-01T00:00:00+00:00",
      "lastIssuedAt": null,
      "lastInvoiceNumber": null,
      "lastInvoiceId": null,
      "lastDocumentType": null,
      "lastFailedAt": null,
      "lastFailureReason": null,
      "balance": null,
      "balanceStep": null,
      "subtotal": "1499.00",
      "vatTotal": "284.81",
      "total": "1783.81",
      "estimatedSubtotal": "1499.00",
      "estimatedVatTotal": "284.81",
      "estimatedTotal": "1783.81"
    }
  ],
  "total": 15,
  "page": 1,
  "limit": 10
}
```

## Summary and counts

With `withSummary=1` the response also carries the figures shown above the list in the app. Both cover all the company's templates, deleted ones excepted, and ignore the other query parameters.

```json
{
  "summary": {
    "active": { "count": 11, "monthlyTotals": [{ "currency": "RON", "amount": "23400.00" }] },
    "dueSoon": {
      "count": 1,
      "totals": [{ "currency": "RON", "amount": "302.50" }],
      "next": { "id": "rec-inv-uuid-4", "reference": "Hosting", "clientName": "Evo Retail SRL", "nextIssuanceDate": "2026-12-20" }
    },
    "failed": {
      "count": 1,
      "latest": {
        "id": "rec-inv-uuid-5", "reference": "Chirie spatiu", "clientName": "Nova Clinic SRL",
        "lastFailedAt": "2026-12-15T06:00:12+02:00", "lastFailureReason": "Clientul \"Nova Clinic SRL\" este blocat si nu poate fi facturat."
      }
    }
  },
  "counts": { "all": 14, "active": 11, "paused": 3, "dueSoon": 1, "overdue": 0, "failed": 1 }
}
```

| Count | Templates counted | Same rows as the filter |
|-------|-------------------|-------------------------|
| `all` | All | none |
| `active` | `isActive` is true | `isActive=true` |
| `paused` | `isActive` is false | `isActive=false` |
| `dueSoon` | Active, next issue date from today to 7 days from today, not after `stopDate` | `due=soon` |
| `overdue` | Active, next issue date before today | `due=past` |
| `failed` | The latest attempt to issue failed | `failed=1` |

The amounts are estimates with VAT: `estimatedTotal` of each template, which converts lines priced in a reference currency at today's BNR rate. They are added up per currency, largest first, never across currencies.

- `active.monthlyTotals` turns each active template into a monthly amount: weekly templates count 52 / 12 times, monthly once, every two months 1/2, quarterly 1/3, every six months 1/6 and yearly 1/12. One-off templates (`once`) are left out.
- `dueSoon.totals` adds the estimated total of each template due in the next 7 days, one issue each. `next` is the one due first, null when none is due.
- `failed.latest` is the template whose attempt failed most recently, null when none failed.

## Errors

Errors have the form `{"error": "message"}`.

| Status | Description |
|--------|-------------|
| 401 | Missing or invalid authentication token |
| 403 | Missing permission |
| 404 | Company not found |

## Related Endpoints

- [Get recurring invoice](/api-reference/recurring-invoices/get)
- [Create recurring invoice](/api-reference/recurring-invoices/create)
- [Update recurring invoice](/api-reference/recurring-invoices/update)
