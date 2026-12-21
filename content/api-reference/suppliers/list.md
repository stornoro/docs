---
title: List suppliers
description: Retrieve a paginated list of suppliers with incoming invoice statistics.
---

# List suppliers

Retrieves a paginated list of suppliers for the authenticated company, with the number and total of incoming invoices received from each. Results can be searched, filtered and sorted.

```http
GET /api/v1/suppliers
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
| `search` | string | No | Words in any order, matched against name, CIF, VAT code, email and registration number. See [how text is matched](/api-reference/search/overview#how-text-is-matched) |
| `sort` | string | No | `recent` (default), `mostInvoiced`, `mostInvoices`, `recentActivity`, `name` or `openBalance` (largest open balance first, then name). `mostInvoiced` and `mostInvoices` order by the net amount and the invoice count of the last 12 months, `recentActivity` by the last issued invoice, and none of them counts drafts, cancelled or rejected invoices or proformas. Each order ends on the supplier id, so consecutive pages never overlap. An unknown value falls back to `recent` |
| `vatPayer` | string | No | `yes` or `no` |
| `hasInvoices` | string | No | `active` (at least one incoming invoice) or `dormant` (none) |
| `source` | string | No | `anaf_sync` or `manual` |
| `hasOpenBalance` | boolean | No | `1` keeps suppliers with at least one invoice left to pay |
| `hasOverdue` | boolean | No | `1` keeps suppliers with at least one unpaid invoice past its due date |
| `noRecentInvoices` | boolean | No | `1` keeps suppliers without an invoice in the last 12 months (this month and the 11 before it) |
| `anafInactive` | boolean | No | `1` keeps suppliers marked inactive by ANAF at the last verification |
| `withSummary` | boolean | No | `1` adds `counts`, `summary` and `rows` to the response. See [Summary](#summary) |

## Response

### Response Schema

| Field | Type | Description |
|-------|------|-------------|
| `data` | array | Array of supplier objects |
| `total` | integer | Total number of suppliers matching the filters |
| `page` | integer | Current page number |
| `limit` | integer | Items per page |
| `currency` | string | Default currency of the company, used for `invoiceTotal` |
| `hasForeignCurrencies` | boolean | Whether the company has incoming invoices in other currencies |
| `counts` | object | Only with `withSummary`. See [Summary](#summary) |
| `summary` | object \| null | Only with `withSummary`. `null` without the `invoice.view` permission |
| `rows` | object | Only with `withSummary`. Empty without the `invoice.view` permission |

### Supplier Object

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique identifier |
| `name` | string | Supplier name |
| `cif` | string \| null | Tax identification number |
| `vatCode` | string \| null | Full VAT code with country prefix |
| `isVatPayer` | boolean | Whether the supplier is registered for VAT |
| `address` | string \| null | Street address |
| `city` | string \| null | City |
| `county` | string \| null | County |
| `email` | string \| null | Email address |
| `phone` | string \| null | Phone number |
| `lastSyncedAt` | string \| null | Timestamp of the last synchronization |
| `source` | string | `anaf_sync` or `manual` |
| `affiliated` | boolean | Affiliated party flag |
| `inactive` | boolean \| null | Inactive taxpayer status from the last verification |
| `vatRegistered` | boolean \| null | VAT registration from the last verification |
| `vatOnCollection` | boolean \| null | VAT on collection from the last verification |
| `efacturaRegistered` | boolean \| null | Presence in the e-Factura register |
| `viesValid` | boolean \| null | VIES validation result |
| `vatStatusCheckedAt` | string \| null | Timestamp of the last verification |
| `createdAt` | string | Creation timestamp |
| `invoiceCount` | integer | Number of incoming invoices from this supplier, matched by CIF, of any status except deleted |
| `invoiceTotal` | number | Total of those invoices, converted to the company currency |
| `lastInvoiceDate` | string \| null | Issue date of the most recent of those invoices |

## Summary

With `withSummary=1` the response carries the figures of the list page. They count the invoices the [supplier insights](/api-reference/insights/overview) count: received invoices linked to the supplier, without drafts, cancelled, rejected or deleted invoices and proformas. The lifetime fields of the supplier object above keep their older rule.

Open amounts include VAT and are kept per currency: amounts in different currencies are never added together. Net amounts come from the monthly insights summaries, exclude VAT and are in the company currency. The 12-month window is this month, which is not over yet, and the 11 months before it.

### `counts`

Suppliers of the whole company under each quick filter. Not narrowed by `search` or the other filters.

| Field | Type | Description |
|-------|------|-------------|
| `all` | integer | Every supplier |
| `unpaid` | integer | Suppliers matching `hasOpenBalance=1` |
| `overdue` | integer | Suppliers matching `hasOverdue=1` |
| `inactive` | integer | Suppliers matching `anafInactive=1` |
| `nonVatPayer` | integer | Suppliers matching `vatPayer=no` |
| `noRecentInvoices` | integer | Suppliers matching `noRecentInvoices=1` |

### `summary`

Company-wide figures. Only invoices of suppliers still in the list count, so the figures match the rows.

| Field | Type | Description |
|-------|------|-------------|
| `asOf` | string | The day the figures were computed, `Y-m-d`. An invoice is overdue when its due date is before this day |
| `currency` | string | Currency of `net` |
| `period` | object | `from` and `to`, the first days of the oldest and the newest month of the window |
| `open` | array | One entry per currency, largest first: `currency`, `total` (left to pay), `overdue`, `partners` and `overduePartners` (suppliers behind each), `oldestOverdueDate` |
| `openPartners` | integer | Suppliers with something left to pay, in any currency |
| `overduePartners` | integer | Suppliers with an overdue invoice, in any currency |
| `oldestOverdueDate` | string \| null | Earliest due date among overdue invoices |
| `net` | string | Net purchases of the company over the window, the same figure the insights show |
| `invoicedPartners` | integer | Suppliers with at least one invoice in the window |

### `rows`

Supplier UUID to the figures of that supplier, for every supplier of the page.

| Field | Type | Description |
|-------|------|-------------|
| `net` | string | Net purchases over the window, in the company currency |
| `invoiceCount` | integer | Invoices over the window |
| `open` | array | One entry per currency with something left to pay, largest first: `currency`, `total`, `overdue`, `openCount`, `overdueCount`, `oldestOverdueDate`, `nextDueDate` (earliest due date that has not passed) |
| `lastInvoiceDate` | string \| null | Issue date of the latest invoice |

## Example Request

```bash
curl -X GET 'https://api.storno.ro/api/v1/suppliers?page=1&limit=10&sort=name' \
  -H 'Authorization: Bearer YOUR_TOKEN' \
  -H 'X-Company: company-uuid'
```

## Example Response

```json
{
  "data": [
    {
      "id": "c3d4e5f6-a7b8-9012-cdef-123456789012",
      "name": "Energie Exemplu SA",
      "cif": "12345678",
      "vatCode": "RO12345678",
      "isVatPayer": true,
      "address": "Bd. Exemplu, Nr. 74",
      "city": "Bucuresti Sectorul 3",
      "email": "relatii@energie.example",
      "lastSyncedAt": "2026-02-10 10:15:00",
      "source": "anaf_sync",
      "affiliated": false,
      "inactive": false,
      "vatRegistered": true,
      "vatOnCollection": false,
      "efacturaRegistered": true,
      "viesValid": null,
      "vatStatusCheckedAt": "2026-02-10 06:40:12",
      "createdAt": "2025-06-01 08:00:00",
      "invoiceCount": 12,
      "invoiceTotal": 4580.5,
      "lastInvoiceDate": "2026-02-10"
    }
  ],
  "total": 23,
  "page": 1,
  "limit": 10,
  "currency": "RON",
  "hasForeignCurrencies": false
}
```

### Example with the summary

```bash
curl -X GET 'https://api.storno.ro/api/v1/suppliers?sort=openBalance&hasOverdue=1&withSummary=1' \
  -H 'Authorization: Bearer YOUR_TOKEN' \
  -H 'X-Company: company-uuid'
```

Next to `data` and the other fields above:

```json
{
  "counts": { "all": 86, "unpaid": 14, "overdue": 3, "inactive": 2, "nonVatPayer": 9, "noRecentInvoices": 21 },
  "summary": {
    "asOf": "2026-12-16",
    "currency": "RON",
    "period": { "from": "2026-01-01", "to": "2026-12-01" },
    "open": [
      { "currency": "RON", "total": "48310.40", "overdue": "6240.00", "partners": 14, "overduePartners": 3, "oldestOverdueDate": "2026-10-18" }
    ],
    "openPartners": 14,
    "overduePartners": 3,
    "oldestOverdueDate": "2026-10-18",
    "net": "412870.00",
    "invoicedPartners": 65
  },
  "rows": {
    "c3d4e5f6-a7b8-9012-cdef-123456789012": {
      "net": "7560.00",
      "invoiceCount": 12,
      "open": [
        { "currency": "RON", "total": "630.00", "overdue": "630.00", "openCount": 1, "overdueCount": 1, "oldestOverdueDate": "2026-12-05", "nextDueDate": null }
      ],
      "lastInvoiceDate": "2026-11-20"
    }
  }
}
```

## Create a supplier

```http
POST /api/v1/suppliers
```

Suppliers are created from incoming invoices during synchronization, and can also be created manually.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | Yes | Supplier name |
| `county` | string | Yes | County |
| `city` | string | Yes | City |
| `address` | string | Yes | Street address |
| `registrationNumber` | string | Yes | Trade register number |
| `cif` | string | No | Tax identification number |
| `vatCode` | string | No | Full VAT code with country prefix |
| `isVatPayer` | boolean | No | Default `false` |
| `country` | string | No | Default `RO` |
| `postalCode`, `email`, `phone`, `bankName`, `bankAccount`, `notes` | string | No | Contact and banking details |
| `affiliated` | boolean | No | Affiliated party flag |

Returns `201` with `{"supplier": {...}}`. If a supplier with the same `cif` already exists, returns `200` with `{"supplier": {...}, "existing": true}`. A missing required field returns `422` with `{"error": "County is required."}` (or the matching message).

## Errors

| Status Code | Description |
|-------------|-------------|
| 401 | Invalid or missing authentication token |
| 403 | Permission denied |
| 404 | Company not found |

Error responses have the form `{"error": "message"}`.

## Related Endpoints

- [Get supplier](/api-reference/suppliers/get)
- [Update supplier](/api-reference/suppliers/update)
- [Delete supplier](/api-reference/suppliers/delete)
