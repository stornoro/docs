---
title: List invoices
description: Retrieve a paginated list of invoices with optional filtering and sorting
---

# List invoices

Retrieves a paginated list of invoices for the specified company. Supports filtering by status, date range, client, and search terms.

```
GET /api/v1/invoices
```

## Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `Authorization` | string | Yes | Bearer token for authentication |
| `X-Company` | string | Yes | Company UUID to scope the request. Optional only when the account has a single company |

## Query parameters

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `page` | integer | 1 | Page number for pagination |
| `limit` | integer | 10 | Number of items per page (max 20; larger values are reduced to 20) |
| `search` | string | - | Words in any order, matched against the number, sender and receiver name and CIF, and the linked client's name, CUI, CNP and VAT code. See [how text is matched](/api-reference/search/overview#how-text-is-matched) |
| `status` | string | - | Filter by document status (see the values below). An unknown value is not rejected cleanly and returns `500` |
| `direction` | string | - | Filter by direction: `incoming` or `outgoing` |
| `from` | string | - | Start date filter (ISO 8601 format: YYYY-MM-DD) |
| `to` | string | - | End date filter (ISO 8601 format: YYYY-MM-DD) |
| `clientId` | string | - | Filter by client UUID |
| `type` | string | - | Filter by document type: `invoice`, `credit_note` or `proforma` |
| `sort` | string | issueDate | Field to sort by: `number`, `issueDate`, `total`, `status`, `direction`, `createdAt`. Other values fall back to `issueDate` |
| `order` | string | desc | Sort order: `asc` or `desc` |
| `paymentState` | string | - | Quick filter on the balance: `open`, `partial` or `overdue`. See [quick filters](#quick-filters). Another value returns `400` |
| `efacturaState` | string | - | Quick filter on e-Factura, outgoing invoices only: `not_sent` or `rejected`. See [quick filters](#quick-filters). Another value returns `400` |
| `seriesId` | string | - | Filter by document series UUID |
| `withSummary` | boolean | false | Adds `summary`, `counts` and `efacturaStates` to the response. See [summary and counts](#summary-and-counts) |

### Status values

- `draft` - Invoice is being edited
- `issued` - Invoice has been issued
- `sent_to_provider` - Submitted to the e-invoice provider
- `validated` - Provider validation successful
- `rejected` - Provider validation failed
- `cancelled` - Invoice has been cancelled
- `synced` - Received invoice synced from the provider
- `refund` - Issued credit note or storno
- `refunded` - Invoice that has been refunded
- `converted` - Converted into another document
- `paid`, `partially_paid`, `overdue` - Accepted by the filter, but the API never sets them on invoices it creates or pays; use `isPaid` or `isOverdue`

The list also accepts `isPaid`, `isOverdue`, `isDuplicate`, `isLateSubmission`, `currency`, `supplierId`, `totalMin`, `totalMax`, `vatTotalMin` and `vatTotalMax`. `dateFrom` and `dateTo` are accepted as other names for `from` and `to`.

### Quick filters

An invoice "counts" when it is not deleted, not a draft, not cancelled, not rejected and not a proforma.

| Filter | Invoices returned |
|--------|-------------------|
| `status=draft` | Drafts |
| `paymentState=open` | Invoices that count, with `paidAt` empty and `total - amountPaid` above zero. Credit notes and stornos have a negative balance and are never open |
| `paymentState=partial` | Open, and `amountPaid` above zero |
| `paymentState=overdue` | Open, and `dueDate` before today. An invoice can be partial and overdue at once |
| `efacturaState=not_sent` | Outgoing, status `issued`, `refund` or `refunded`, never uploaded to ANAF and with no ANAF answer. Invoices waiting for their scheduled automatic submission are included |
| `efacturaState=rejected` | Outgoing, status `rejected`: refused by ANAF, or the upload failed before ANAF saw it |

`paymentState` differs from `isPaid=false` and `isOverdue=true`, which keep their older meaning: they look at `paidAt` only and can return drafts, cancelled invoices and credit notes.

## Request

{% code-snippet-group %}

{% code-snippet title="cURL" %}
```bash
curl https://api.storno.ro/api/v1/invoices?page=1&limit=10&status=issued&direction=outgoing \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "X-Company: 550e8400-e29b-41d4-a716-446655440000"
```
{% /code-snippet %}

{% code-snippet title="JavaScript" %}
```javascript
const response = await fetch('https://api.storno.ro/api/v1/invoices?page=1&limit=10&status=issued&direction=outgoing', {
  method: 'GET',
  headers: {
    'Authorization': 'Bearer YOUR_TOKEN',
    'X-Company': '550e8400-e29b-41d4-a716-446655440000'
  }
});

const data = await response.json();
```
{% /code-snippet %}

{% /code-snippet-group %}

## Response

Returns a page of invoices with summary information. Decimal amounts are strings and dates are ISO 8601 date-times.

```json
{
  "data": [
    {
      "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "number": "FAC0001",
      "documentType": "invoice",
      "status": "issued",
      "direction": "outgoing",
      "currency": "RON",
      "issueDate": "2024-02-15T00:00:00+00:00",
      "dueDate": "2024-03-15T00:00:00+00:00",
      "subtotal": "1000.00",
      "vatTotal": "210.00",
      "total": "1210.00",
      "amountPaid": "500.00",
      "balance": "710.00",
      "paidAt": null,
      "clientName": "Acme Corporation SRL",
      "client": {
        "id": "a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b4c5d",
        "name": "Acme Corporation SRL",
        "cui": "98765432"
      },
      "supplier": null,
      "parentDocumentId": null,
      "scheduledSendAt": null
    }
  ],
  "total": 156,
  "page": 1,
  "limit": 10,
  "currency": "RON",
  "distinctCurrencies": ["RON", "EUR"],
  "totals": {
    "subtotal": "1000.00",
    "vatTotal": "210.00",
    "total": "1210.00",
    "receivable": "710.00",
    "payable": "0.00"
  }
}
```

### Response fields

| Field | Type | Description |
|-------|------|-------------|
| `data` | array | Invoices on this page |
| `total` | integer | Number of invoices matching the filters |
| `page` | integer | Current page number |
| `limit` | integer | Items per page |
| `currency` | string | Currency used for `totals` (the `currency` filter, else the company default) |
| `distinctCurrencies` | array | Currencies used by the company's invoices |
| `totals` | object or null | Sums over all matching invoices, cancelled ones excluded: `subtotal`, `vatTotal`, `total`, `receivable`, `payable`. `null` when `totalCapped` is true |
| `totalCapped` | boolean | True when the search text is too common to count in a [large company](/api-reference/search/overview#large-companies): `total` then stops at 1000 |

The number of pages is `ceil(total / limit)`.

### Summary and counts

With `withSummary=1` the response carries three more fields. Without it they are absent and nothing else changes.

```json
{
  "summary": {
    "asOf": "2026-12-16",
    "period": { "from": "2026-12-01", "to": "2026-12-31" },
    "outgoing": {
      "open": [
        {
          "currency": "RON",
          "amount": "86420.00",
          "invoiceCount": 19,
          "overdueAmount": "23595.00",
          "overdueCount": 3,
          "oldestOverdueDueDate": "2026-09-02"
        }
      ],
      "invoiced": [
        { "currency": "RON", "net": "64300.00", "invoiceCount": 38 }
      ]
    }
  },
  "counts": {
    "all": 38,
    "draft": 2,
    "open": 19,
    "partial": 1,
    "overdue": 3,
    "notSent": 1,
    "rejected": 1
  },
  "efacturaStates": {
    "7c9e6679-7425-40de-944b-e07fc1f90ae7": "validated"
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `summary.asOf` | string | The day "overdue" is measured against (YYYY-MM-DD) |
| `summary.period` | object | The `from` and `to` of the request, or `null` for an open side |
| `summary.outgoing`, `summary.incoming` | object | One block per direction: the one in `direction`, or both when it is not set. Money owed to the company and money it owes are never added together |
| `summary.*.open` | array | Open balance over every issue date, one entry per currency, the company currency first. `amount` and `overdueAmount` are the remaining balance (`total - amountPaid`) with VAT. Same definition as `paymentState=open` |
| `summary.*.invoiced` | array | Net amount (`subtotal`, without VAT) of the invoices that count, issued in the period, one entry per currency. Credit notes lower it |
| `counts` | object | How many invoices each quick filter returns for the direction and period of the request, across every currency. Search and the other filters are not applied. `all` counts every invoice of the direction and period. `notSent` and `rejected` are absent when `direction=incoming` |
| `efacturaStates` | object | Invoice id to its e-Factura state, for the invoices on this page |

Amounts in different currencies are never summed: a company with RON and EUR invoices gets two entries.

The e-Factura states are:

- Outgoing: `draft`, `cancelled`, `not_sent`, `scheduled` (waits for the automatic submission), `processing` (uploaded, no answer yet), `validated`, `rejected`, and `none` for a status outside these.
- Incoming: `received` (downloaded from the SPV), `imported` (from a file) or `manual` (typed in). Nothing is owed to ANAF for an incoming invoice.

`not_sent` and `scheduled` together are the invoices counted by `counts.notSent`.

### Invoice object fields

Each item holds, among others, the following fields. See [Get invoice details](/api-reference/invoices/get) for the full object.

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Invoice UUID |
| `number` | string | Invoice number |
| `documentType` | string | `invoice`, `credit_note` or `proforma` |
| `status` | string | Current status |
| `direction` | string | `incoming` or `outgoing` |
| `currency` | string | ISO 4217 currency code |
| `issueDate`, `dueDate` | string | ISO 8601 date-time |
| `subtotal`, `vatTotal`, `total` | string | Decimal amounts |
| `amountPaid`, `balance` | string | Amount paid and remaining balance |
| `paidAt` | string or null | When the invoice was fully paid |
| `clientName` | string | Client name |
| `client` | object | Client summary |
| `supplier` | object or null | Supplier, set on received invoices |
| `parentDocumentId` | string or null | Invoice a credit note refers to |
| `scheduledSendAt` | string or null | When the automatic e-Factura submission is due |

## Error codes

Error bodies have the form `{"error": "message"}`.

| Code | Description |
|------|-------------|
| `400` | Unknown `paymentState` or `efacturaState` value |
| `401` | Missing or invalid authentication token |
| `403` | The user does not have the permission to view invoices |
| `404` | Company not found, or the token has no access to it |
