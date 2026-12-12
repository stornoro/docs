---
title: Supplier insights
description: What the company buys from a supplier, what is payable, price increases and missing months
method: GET
endpoint: /api/v1/suppliers/{uuid}/insights
---

# Supplier insights

Summary of one supplier over the last 12 months, current month included, built from received invoices. See [Insights](/api-reference/insights/overview) for which invoices count and how items are grouped. The MCP tool is `suppliers_insights`.

## Request

```
GET /api/v1/suppliers/{uuid}/insights
```

| Name | Type | Description |
|------|------|-------------|
| `uuid` | path | The supplier's UUID |
| `X-Company` | header | Company context. Optional, the supplier's own company is used |

Needs `client.view` and `invoice.view`.

## Response

```json
{
  "asOf": "2026-11-29",
  "currency": "RON",
  "period": { "from": "2025-12-01", "to": "2026-11-01" },
  "updatedAt": "2026-11-29T09:14:02+00:00",
  "purchases": {
    "net": "9600.00",
    "invoiceCount": 12,
    "companyNet": "48000.00",
    "share": 20.0,
    "currentMonthNet": "900.00",
    "previousMonthNet": "800.00",
    "monthChangePercent": 12.5
  },
  "payable": {
    "openCount": 2,
    "totals": [{ "currency": "RON", "total": "1071.00", "overdue": "0.00" }],
    "next": [
      { "invoiceId": "00000000-0000-4000-8000-000000000002", "number": "FZ-1187", "dueDate": "2026-12-05", "balance": "1071.00", "currency": "RON", "overdue": false }
    ]
  },
  "monthly": [{ "month": "2025-12", "net": "800.00", "invoiceCount": 1 }],
  "topItems": [
    { "hash": "0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f", "name": "Abonament lunar", "unit": "luna", "net": "7200.00", "share": 75.0, "invoiceCount": 12, "quantity": 12.0, "grouped": true, "samples": ["Abonament lunar 01/11/2026 30/11/2026"] }
  ],
  "priceWatch": {
    "hash": "0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f",
    "name": "Transport",
    "currency": "RON",
    "unitPrice": "110.00",
    "previousPrice": "100.00",
    "month": "2026-11",
    "previousMonth": "2026-10",
    "changePercent": 10.0,
    "quantity": 20.0,
    "impact": "200.00",
    "history": [{ "month": "2026-10", "unitPrice": "100.00", "quantity": 18.0 }, { "month": "2026-11", "unitPrice": "110.00", "quantity": 20.0 }]
  },
  "prices": {
    "items": [
      {
        "hash": "0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f",
        "name": "Transport",
        "unit": "buc",
        "currency": "RON",
        "firstMonth": "2026-01",
        "firstPrice": "95.00",
        "lastMonth": "2026-11",
        "lastPrice": "110.00",
        "changePercent": 15.8,
        "lastChangePercent": 10.0,
        "direction": "up",
        "history": [{ "month": "2026-01", "unitPrice": "95.00" }, { "month": "2026-11", "unitPrice": "110.00" }]
      }
    ],
    "up": 1,
    "down": 0,
    "stable": 3,
    "avgChangePercent": 4.2
  },
  "periods": {
    "hash": "0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f",
    "name": "Abonament lunar",
    "months": [
      { "month": "2026-08", "invoices": 1, "status": "ok", "periods": [{ "from": "2026-08-01", "to": "2026-08-31", "invoices": 1 }] },
      { "month": "2026-09", "invoices": 0, "status": "missing", "periods": [] },
      { "month": "2026-10", "invoices": 1, "status": "ok", "periods": [{ "from": "2026-10-01", "to": "2026-10-31", "invoices": 1 }] }
    ],
    "missing": ["2026-09"],
    "repeated": []
  }
}
```

`monthly` has 12 entries and `priceWatch.history` up to 6, shortened here. `topItems` has up to 5, `prices.items` up to 10.

## Fields

| Field | Meaning |
|---|---|
| `purchases.net` | Net purchases from this supplier in the window |
| `purchases.share` | `net` as a percent of all purchases of the company. `null` when those are 0 |
| `purchases.monthChangePercent` | Current month against the previous one. `null` when the previous month is 0 |
| `payable` | Open received invoices of the supplier, VAT included, per invoice currency. Not converted |
| `payable.totals[].overdue` | The part of `total` whose due date is before `asOf` |
| `payable.next` | Up to 5 open invoices, earliest due date first. Undated ones come last |
| `priceWatch` | The item whose unit price (net divided by quantity) rose the most between its last two months of purchases, weighted by `impact`, the extra cost at the latest quantity. Only increases of 1 percent or more count. `null` when no item rose. Prices are compared inside one currency |
| `prices` | How the supplier's prices moved over the 12 months, for each of its 30 largest items bought in at least two months, in the order of what was spent on them: first and last unit price, `changePercent` between them, `lastChangePercent` between the last two months, and `direction` (`up` or `down` from 1 percent, `stable` otherwise). `up`, `down` and `stable` count all such items; `avgChangePercent` is their change weighted by what was spent on each, in RON. `null` when no item was bought twice |
| `periods` | The billed periods of the largest of the top items that names at least 3 periods in its descriptions. One entry per month a period started in, from the first to the last. `status` is `ok` for one invoice, `missing` for none, `repeated` for more than one |

## Errors

| Status | Meaning |
|---|---|
| `403` | Missing `client.view` or `invoice.view` |
| `404` | The supplier does not exist or belongs to another company |
