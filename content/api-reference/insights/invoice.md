---
title: Invoice insights
description: How one invoice compares with the partner's usual one, when it will probably be paid, and what changed in its lines
method: GET
endpoint: /api/v1/invoices/{uuid}/insights
---

# Invoice insights

Context for one invoice. The shape depends on `direction`: an issued invoice gets a payment forecast and the client's exposure, a received invoice gets its lines, price changes and the due week. See [Insights](/api-reference/insights/overview) for the shared rules. The MCP tool is `invoices_insights`.

## Request

```
GET /api/v1/invoices/{uuid}/insights
```

| Name | Type | Description |
|------|------|-------------|
| `uuid` | path | The invoice's UUID |

Needs view access to that invoice.

## Response, issued invoice

```json
{
  "asOf": "2026-11-29",
  "direction": "outgoing",
  "currency": "RON",
  "partyId": "00000000-0000-4000-8000-000000000003",
  "usual": {
    "net": "1500.00",
    "median": "1000.00",
    "basedOn": 8,
    "minimum": 5,
    "differencePercent": 50.0,
    "history": [
      { "invoiceId": "00000000-0000-4000-8000-000000000004", "number": "FACT0030", "issueDate": "2026-10-02", "net": "1000.00", "current": false },
      { "invoiceId": "00000000-0000-4000-8000-000000000005", "number": "FACT0042", "issueDate": "2026-11-20", "net": "1500.00", "current": true }
    ]
  },
  "expectedPayment": {
    "date": "2026-12-16",
    "dueDate": "2026-12-10",
    "avgDaysLate": 6.4,
    "basedOn": 9,
    "minimum": 5,
    "passed": false
  },
  "exposure": { "currency": "RON", "balance": "2975.00", "overdue": "1190.00", "openCount": 3 }
}
```

## Response, received invoice

```json
{
  "asOf": "2026-11-29",
  "direction": "incoming",
  "currency": "RON",
  "partyId": "00000000-0000-4000-8000-000000000006",
  "usual": { "net": "900.00", "median": "800.00", "basedOn": 11, "minimum": 5, "differencePercent": 12.5, "history": [] },
  "lines": [
    { "lineId": "00000000-0000-4000-8000-000000000007", "name": "Transport", "unit": "buc", "quantity": 20.0, "unitPrice": "45.00", "net": "900.00", "share": 100.0, "period": { "from": "2026-11-01", "to": "2026-11-30" } }
  ],
  "priceChanges": [
    {
      "lineId": "00000000-0000-4000-8000-000000000007",
      "name": "Transport",
      "unit": "buc",
      "unitPrice": "45.00",
      "previousPrice": "40.00",
      "previousMonth": "2026-10",
      "changePercent": 12.5,
      "quantity": 20.0,
      "impact": "100.00",
      "history": [
        { "month": "2026-10", "unitPrice": "40.00", "current": false },
        { "month": "2026-11", "unitPrice": "45.00", "current": true }
      ]
    }
  ],
  "dueWeek": {
    "from": "2026-12-07",
    "to": "2026-12-13",
    "currency": "RON",
    "current": "1071.00",
    "others": "2380.00",
    "total": "3451.00",
    "days": [{ "date": "2026-12-10", "others": "2380.00", "current": "1071.00" }]
  }
}
```

`usual.history` and `dueWeek.days` are shortened here. `dueWeek.days` has 7 entries.

## Fields

| Field | Meaning |
|---|---|
| `partyId` | The linked client (issued) or supplier (received). `null` when the invoice has none, and then `usual` and the party-based fields are `null` |
| `usual.median` | Median net value of up to 11 earlier invoices of the same partner, direction and currency, issued on or before this one |
| `usual.basedOn` | How many invoices the median uses. `differencePercent` is `null` below `minimum` |
| `usual.history` | Those invoices, oldest first, then this one with `current: true` |
| `expectedPayment.date` | The due date moved by the client's average delay of the last 12 months, rounded to days. `null` when the client has fewer than `minimum` fully paid invoices |
| `expectedPayment.passed` | The forecast date is before `asOf` |
| `expectedPayment` | `null` for a paid invoice, one without a due date, or one with nothing left to pay |
| `exposure` | What the client owes on open issued invoices in this invoice's currency, VAT included, with the overdue part and the count |
| `lines` | Up to 10 lines under their clean item name, largest first. `period` is the billed period found in the description, else `null` |
| `priceChanges` | Lines whose unit price differs by 1 percent or more from the item's previous month of purchases from the same supplier in the same currency. Largest `impact` first. `impact` is the price difference times this invoice's quantity |
| `dueWeek` | Received invoices of every supplier falling due in the Monday to Sunday week of this invoice's due date, in this invoice's currency, VAT included. `null` without a due date |

## Errors

| Status | Meaning |
|---|---|
| `403` | No view access to the invoice |
| `404` | The invoice does not exist or belongs to another company |
