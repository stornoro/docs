---
title: Client insights
description: How a client pays, what it buys and its share of sales over the last 12 months
method: GET
endpoint: /api/v1/clients/{uuid}/insights
---

# Client insights

Summary of one client over the last 12 months, current month included. See [Insights](/api-reference/insights/overview) for which invoices count and how items are grouped. The MCP tool is `clients_insights`.

## Request

```
GET /api/v1/clients/{uuid}/insights
```

| Name | Type | Description |
|------|------|-------------|
| `uuid` | path | The client's UUID |
| `X-Company` | header | Company context. Optional, the client's own company is used |

Needs `client.view` and `invoice.view`.

## Response

```json
{
  "asOf": "2026-11-29",
  "currency": "RON",
  "period": { "from": "2025-12-01", "to": "2026-11-01" },
  "updatedAt": "2026-11-29T09:14:02+00:00",
  "payment": {
    "avgDaysLate": 6.4,
    "paidCount": 9,
    "previousAvgDaysLate": 2.0,
    "previousPaidCount": 7,
    "minimum": 5,
    "points": [
      { "invoiceId": "00000000-0000-4000-8000-000000000001", "number": "FACT0031", "issueDate": "2026-09-02", "dueDate": "2026-09-12", "paidOn": "2026-09-20", "daysLate": 8 }
    ]
  },
  "sales": {
    "net": "18400.00",
    "invoiceCount": 11,
    "companyNet": "92000.00",
    "share": 20.0,
    "lastInvoiceDate": "2026-11-18",
    "daysSinceLastInvoice": 11
  },
  "monthly": [
    { "month": "2025-12", "net": "1200.00", "invoiceCount": 1 },
    { "month": "2026-01", "net": "0.00", "invoiceCount": 0 }
  ],
  "topItems": [
    {
      "hash": "0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f",
      "name": "Servicii consultanta",
      "unit": "ora",
      "net": "12000.00",
      "share": 65.2,
      "invoiceCount": 9,
      "quantity": 80.0,
      "grouped": true,
      "samples": ["Servicii consultanta 01/11/2026 30/11/2026", "Servicii consultanta 01/10/2026 31/10/2026"]
    }
  ]
}
```

`monthly` has 12 entries, shortened here. `topItems` has up to 5.

## Fields

| Field | Meaning |
|---|---|
| `updatedAt` | When the summary rows behind the answer were last rewritten. `null` when the client has no rows |
| `payment.avgDaysLate` | Average of payment date minus due date, in days, over the 12 months. Negative means early. `null` below `minimum` fully paid invoices |
| `payment.paidCount` | Fully paid invoices with a due date that went into the average |
| `payment.previousAvgDaysLate`, `previousPaidCount` | The same for the 12 months before the window, with the same minimum |
| `payment.points` | The last 12 fully paid invoices, oldest first. `paidOn` is the last payment date |
| `sales.net` | Net sales to this client in the window |
| `sales.companyNet` | Net sales of the whole company in the window |
| `sales.share` | `net` as a percent of `companyNet`. `null` when `companyNet` is 0 |
| `sales.daysSinceLastInvoice` | Days from the last counted invoice to `asOf`. `null` without invoices |
| `topItems[].share` | The item's net as a percent of `sales.net` |
| `topItems[].grouped`, `samples` | Whether several descriptions were merged, and up to 3 of them as received |

## Errors

| Status | Meaning |
|---|---|
| `403` | Missing `client.view` or `invoice.view` |
| `404` | The client does not exist or belongs to another company |
