---
title: List clients
description: Retrieve a paginated list of clients with invoice statistics.
---

# List clients

Retrieves a paginated list of clients for the authenticated company, with the number and total of outgoing invoices issued to each. Results can be searched, filtered and sorted.

```http
GET /api/v1/clients
```

## Request

### Headers

| Header | Type | Required | Description |
|--------|------|----------|-------------|
| `Authorization` | string | Yes | Bearer token for authentication |
| `X-Company` | string | No | UUID of the company context. The `company` query parameter is accepted as an alternative, and the header can be omitted when the organization has a single company |

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page` | integer | No | Page number (default: 1) |
| `limit` | integer | No | Items per page (default: 10, maximum: 20) |
| `search` | string | No | Words in any order, matched against name, CUI, CNP, VAT code, email, ID number, registration number, client code and contact person. See [how text is matched](/api-reference/search/overview#how-text-is-matched) |
| `country` | string | No | Filter by country code |
| `sort` | string | No | `recent` (default), `mostInvoiced`, `mostInvoices`, `recentActivity`, `name` or `openBalance` (largest open balance first, then name). `mostInvoiced` and `mostInvoices` order by the net amount and the invoice count of the last 12 months, `recentActivity` by the last issued invoice, and none of them counts drafts, cancelled or rejected invoices or proformas. Each order ends on the client id, so consecutive pages never overlap. An unknown value falls back to `recent` |
| `vatPayer` | string | No | `yes` or `no` |
| `hasInvoices` | string | No | `active` (at least one outgoing invoice) or `dormant` (none) |
| `source` | string | No | `anaf_sync` or `manual` |
| `type` | string | No | `company` or `individual` |
| `hasOpenBalance` | boolean | No | `1` keeps clients with at least one invoice left to collect |
| `hasOverdue` | boolean | No | `1` keeps clients with at least one unpaid invoice past its due date |
| `noRecentInvoices` | boolean | No | `1` keeps clients without an invoice in the last 12 months (this month and the 11 before it) |
| `remindersDisabled` | boolean | No | `1` keeps clients left out of the automatic overdue reminders |
| `hasActiveRecurring` | boolean | No | `1` keeps clients with at least one active recurring invoice |
| `withSummary` | boolean | No | `1` adds `counts`, `summary` and `rows` to the response. See [Summary](#summary) |

## Response

### Response Schema

| Field | Type | Description |
|-------|------|-------------|
| `data` | array | Array of client objects |
| `total` | integer | Total number of clients matching the filters |
| `page` | integer | Current page number |
| `limit` | integer | Items per page |
| `currency` | string | Default currency of the company, used for `invoiceTotal` |
| `hasForeignCurrencies` | boolean | Whether the company has outgoing invoices in other currencies |
| `distinctCountries` | string[] | Country codes present among the company's clients |
| `counts` | object | Only with `withSummary`. See [Summary](#summary) |
| `summary` | object \| null | Only with `withSummary`. `null` without the `invoice.view` permission |
| `rows` | object | Only with `withSummary`. Empty without the `invoice.view` permission |

### Client Object

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique identifier |
| `type` | string | `company` or `individual` |
| `name` | string | Client name or full name |
| `cui` | string \| null | Tax identification number |
| `cnp` | string \| null | Personal identification number |
| `vatCode` | string \| null | Full VAT code with country prefix |
| `isVatPayer` | boolean | Whether the client is registered for VAT |
| `address` | string \| null | Street address |
| `city` | string \| null | City |
| `county` | string \| null | County |
| `email` | string \| null | Email address |
| `phone` | string \| null | Phone number |
| `country` | string | Country code |
| `viesValid` | boolean \| null | VIES validation result (`true` valid, `false` invalid, `null` not validated) |
| `source` | string | `anaf_sync` or `manual` |
| `status` | string | `active`, `warning` or `blocked` |
| `creditLimit` | string \| null | Credit limit in the company currency |
| `affiliated` | boolean | Affiliated party flag |
| `inactive` | boolean \| null | Inactive taxpayer status from the last verification |
| `vatRegistered` | boolean \| null | VAT registration from the last verification |
| `vatOnCollection` | boolean \| null | VAT on collection from the last verification |
| `efacturaRegistered` | boolean \| null | Presence in the e-Factura register |
| `vatStatusCheckedAt` | string \| null | Timestamp of the last verification |
| `overdueRemindersDisabled` | boolean | The automatic overdue reminders skip this client. A preference, not a record of reminders sent |
| `invoiceCount` | integer | Number of outgoing invoices issued to this client, of any status except deleted |
| `invoiceTotal` | number | Total of those invoices, converted to the company currency |
| `lastInvoiceDate` | string \| null | Issue date of the most recent of those invoices |

## Summary

With `withSummary=1` the response carries the figures of the list page. They count the invoices the [client insights](/api-reference/insights/client) count: issued invoices linked to the client, without drafts, cancelled, rejected or deleted invoices and proformas. The lifetime fields of the client object above keep their older rule.

Open amounts include VAT and are kept per currency: amounts in different currencies are never added together. Net amounts come from the monthly insights summaries, exclude VAT and are in the company currency. The 12-month window is this month, which is not over yet, and the 11 months before it.

### `counts`

Clients of the whole company under each quick filter. Not narrowed by `search` or the other filters.

| Field | Type | Description |
|-------|------|-------------|
| `all` | integer | Every client |
| `unpaid` | integer | Clients matching `hasOpenBalance=1` |
| `overdue` | integer | Clients matching `hasOverdue=1` |
| `remindersDisabled` | integer | Clients matching `remindersDisabled=1` |
| `recurring` | integer | Clients matching `hasActiveRecurring=1` |
| `noRecentInvoices` | integer | Clients matching `noRecentInvoices=1` |

### `summary`

Company-wide figures. Only invoices of clients still in the list count, so the figures match the rows.

| Field | Type | Description |
|-------|------|-------------|
| `asOf` | string | The day the figures were computed, `Y-m-d`. An invoice is overdue when its due date is before this day |
| `currency` | string | Currency of `net` |
| `period` | object | `from` and `to`, the first days of the oldest and the newest month of the window |
| `open` | array | One entry per currency, largest first: `currency`, `total` (left to collect), `overdue`, `partners` and `overduePartners` (clients behind each), `oldestOverdueDate` |
| `openPartners` | integer | Clients with something left to collect, in any currency |
| `overduePartners` | integer | Clients with an overdue invoice, in any currency |
| `oldestOverdueDate` | string \| null | Earliest due date among overdue invoices |
| `net` | string | Net sales of the company over the window, the same figure the insights show |
| `invoicedPartners` | integer | Clients with at least one invoice in the window |

### `rows`

Client UUID to the figures of that client, for every client of the page.

| Field | Type | Description |
|-------|------|-------------|
| `net` | string | Net sales over the window, in the company currency |
| `invoiceCount` | integer | Invoices over the window |
| `open` | array | One entry per currency with something left to collect, largest first: `currency`, `total`, `overdue`, `openCount`, `overdueCount`, `oldestOverdueDate`, `nextDueDate` (earliest due date that has not passed) |
| `lastInvoiceDate` | string \| null | Issue date of the latest invoice |
| `payment` | object | `avgDaysLate`: average days between due date and payment of the invoices issued in the window and paid in full, negative when paid early. `null` under `minimum` such invoices (5). `paidCount`: how many there were |
| `hasActiveRecurring` | boolean | The client has at least one active recurring invoice |

## Example Request

```bash
curl -X GET 'https://api.storno.ro/api/v1/clients?page=1&limit=10&sort=name' \
  -H 'Authorization: Bearer YOUR_TOKEN' \
  -H 'X-Company: company-uuid'
```

## Example Response

```json
{
  "data": [
    {
      "id": "b2c3d4e5-f6a7-8901-bcde-f12345678901",
      "type": "company",
      "name": "Acme Corporation SRL",
      "cui": "12345678",
      "cnp": null,
      "vatCode": "RO12345678",
      "isVatPayer": true,
      "address": "Str. Exemplu, Nr. 1",
      "city": "Bucuresti Sectorul 1",
      "email": "contact@acme.example",
      "country": "RO",
      "viesValid": null,
      "source": "manual",
      "status": "active",
      "creditLimit": null,
      "affiliated": false,
      "inactive": false,
      "vatRegistered": true,
      "vatOnCollection": false,
      "efacturaRegistered": true,
      "vatStatusCheckedAt": "2026-02-10 06:40:12",
      "invoiceCount": 24,
      "invoiceTotal": 42780.0,
      "lastInvoiceDate": "2026-02-10"
    }
  ],
  "total": 47,
  "page": 1,
  "limit": 10,
  "currency": "RON",
  "hasForeignCurrencies": false,
  "distinctCountries": ["DE", "RO"]
}
```

### Example with the summary

```bash
curl -X GET 'https://api.storno.ro/api/v1/clients?sort=openBalance&withSummary=1' \
  -H 'Authorization: Bearer YOUR_TOKEN' \
  -H 'X-Company: company-uuid'
```

Next to `data` and the other fields above:

```json
{
  "counts": { "all": 142, "unpaid": 19, "overdue": 2, "remindersDisabled": 4, "recurring": 11, "noRecentInvoices": 37 },
  "summary": {
    "asOf": "2026-12-16",
    "currency": "RON",
    "period": { "from": "2026-01-01", "to": "2026-12-01" },
    "open": [
      { "currency": "RON", "total": "86420.00", "overdue": "23595.00", "partners": 19, "overduePartners": 2, "oldestOverdueDate": "2026-09-02" }
    ],
    "openPartners": 19,
    "overduePartners": 2,
    "oldestOverdueDate": "2026-09-02",
    "net": "1284600.00",
    "invoicedPartners": 105
  },
  "rows": {
    "b2c3d4e5-f6a7-8901-bcde-f12345678901": {
      "net": "120000.00",
      "invoiceCount": 12,
      "open": [
        { "currency": "RON", "total": "21780.00", "overdue": "14520.00", "openCount": 2, "overdueCount": 1, "oldestOverdueDate": "2026-10-28", "nextDueDate": "2026-12-28" }
      ],
      "lastInvoiceDate": "2026-11-28",
      "payment": { "avgDaysLate": 12.4, "paidCount": 10, "minimum": 5 },
      "hasActiveRecurring": false
    }
  }
}
```

## Errors

| Status Code | Description |
|-------------|-------------|
| 401 | Invalid or missing authentication token |
| 403 | Permission denied |
| 404 | Company not found |

Error responses have the form `{"error": "message"}`.

## Related Endpoints

- [Get client](/api-reference/clients/get)
- [Create client](/api-reference/clients/create)
