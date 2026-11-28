---
title: Expenses report
description: Where the money went in one month, against the month before and the same month last year
method: GET
endpoint: /api/v1/reports/expenses
---

# Expenses report

Purchases of one month from received invoices, with the largest suppliers and items and the increases worth a look. See [Insights](/api-reference/insights/overview) for which invoices count. The MCP tool is `reports_expenses`.

## Request

```
GET /api/v1/reports/expenses?month=2026-11
```

Takes the company from `X-Company`.

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `month` | string | current month | `YYYY-MM` |

Needs `report.view` and a plan that includes reports.

## Response

```json
{
  "month": "2026-11",
  "currency": "RON",
  "updatedAt": "2026-11-29T09:14:02+00:00",
  "total": {
    "net": "6000.00",
    "invoiceCount": 14,
    "previousMonthNet": "4000.00",
    "changePercent": 50.0,
    "lastYearNet": "5000.00",
    "yoyPercent": 20.0
  },
  "monthly": [{ "month": "2025-12", "net": "4800.00", "invoiceCount": 10 }],
  "topSuppliers": [
    {
      "id": "00000000-0000-4000-8000-000000000008",
      "name": "Furnizor Demo SRL",
      "net": "3000.00",
      "invoiceCount": 4,
      "previousNet": "1500.00",
      "changePercent": 100.0,
      "share": 50.0,
      "growthContribution": 75.0
    }
  ],
  "topItems": [
    { "name": "Servicii consultanta", "net": "2400.00", "share": 40.0, "suppliers": 2, "invoiceCount": 5 }
  ],
  "signals": [
    { "kind": "total", "supplierId": "00000000-0000-4000-8000-000000000008", "supplierName": "Furnizor Demo SRL", "item": null, "changePercent": 100.0, "amount": "1500.00" },
    { "kind": "price", "supplierId": "00000000-0000-4000-8000-000000000008", "supplierName": "Furnizor Demo SRL", "item": "Transport", "changePercent": 12.5, "amount": "600.00" }
  ]
}
```

`monthly` has 12 entries ending at `month`, shortened here. `topSuppliers` and `topItems` have up to 5.

## Fields

| Field | Meaning |
|---|---|
| `total.net` | Net purchases of the month |
| `total.changePercent` | Against the previous month. `null` when that is 0 |
| `total.lastYearNet`, `yoyPercent` | The same month a year earlier. Both `null` when no summary exists for it |
| `topSuppliers[].previousNet` | The supplier's net in the previous month, `null` when it had none |
| `topSuppliers[].share` | The supplier's net as a percent of `total.net` |
| `topSuppliers[].growthContribution` | The supplier's change against the previous month as a percent of the whole month's growth. `null` when the month did not grow or the supplier has no previous month. Above 100 when other suppliers fell |
| `topItems` | Items grouped by clean name across all suppliers. `suppliers` counts how many sold it |
| `signals` | Up to 3 suppliers and up to 3 items to check |
| `signals[].kind` | `total`: a supplier whose month grew by at least 25 percent and 1000 RON. `price`: an item whose unit price rose by at least 10 percent with an extra cost of at least 500 RON at this month's quantity |
| `signals[].amount` | The growth for `total`, the extra cost for `price`, in the company currency |

## Errors

| Status | Code | Meaning |
|---|---|---|
| `402` | `PLAN_LIMIT` | The plan has no reports |
| `403` | | Missing `report.view` |
| `404` | | Company not found |
| `422` | `INVALID_MONTH` | `month` is not `YYYY-MM` with a month from 01 to 12 |
