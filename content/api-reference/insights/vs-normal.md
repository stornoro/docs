---
title: Month against normal
description: Each supplier or client in one month against its normal month, with the new partners and the regular ones that are missing
method: GET
endpoint: /api/v1/reports/vs-normal
---

# Month against normal

What each supplier or client was invoiced in one month, next to what is normal for that partner. See [Insights](/api-reference/insights/overview) for which invoices count. The MCP tool is `reports_vs_normal`.

## Request

```
GET /api/v1/reports/vs-normal?type=supplier&month=2026-11
```

Takes the company from `X-Company`.

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `type` | string | `supplier` | `supplier` reads received invoices, `client` reads issued invoices |
| `month` | string | current month | `YYYY-MM` |

Needs `report.view` and a plan that includes reports.

## What normal means

Normal is the average net of the months in which the partner had invoices, over the 12 months before the requested month. A month without invoices is left out of the average. A supplier that bills 3000 once a quarter has a normal of 3000, not 1000, so its quarterly invoice does not show up as a rise of 200 percent.

## Response

```json
{
  "type": "supplier",
  "month": "2026-11",
  "currency": "RON",
  "updatedAt": "2026-11-29T09:14:02+00:00",
  "windowMonths": 12,
  "total": {
    "net": "4000.00",
    "normal": "1500.00",
    "changePercent": 166.7,
    "partyCount": 2
  },
  "parties": [
    {
      "id": "00000000-0000-4000-8000-000000000008",
      "name": "Furnizor Demo SRL",
      "net": "3000.00",
      "invoiceCount": 1,
      "normal": "2000.00",
      "monthsSeen": 3,
      "difference": "1000.00",
      "changePercent": 50.0,
      "share": 75.0,
      "isNew": false
    },
    {
      "id": "00000000-0000-4000-8000-000000000009",
      "name": "Furnizor Nou SRL",
      "net": "1000.00",
      "invoiceCount": 1,
      "normal": null,
      "monthsSeen": 0,
      "difference": null,
      "changePercent": null,
      "share": 25.0,
      "isNew": true
    }
  ],
  "othersNet": "0.00",
  "missing": [
    {
      "id": "00000000-0000-4000-8000-000000000010",
      "name": "Furnizor Exemplu SRL",
      "normal": "500.00",
      "monthsSeen": 3
    }
  ]
}
```

## Fields

| Field | Meaning |
|---|---|
| `windowMonths` | How many months before `month` are looked at. Always 12 |
| `total.net` | Net of the month across all partners |
| `total.normal` | The average of the earlier months in which the company had invoices of this type. `null` when there are none |
| `total.changePercent` | `total.net` against `total.normal`. `null` when `normal` is `null` or 0 |
| `total.partyCount` | Partners with a net above 0 in the month, including the ones beyond the 30 listed |
| `parties` | Partners with a net above 0 in the month, largest first, at most 30 |
| `parties[].id`, `name` | `id` is `null` and `name` is empty for invoices with no linked partner |
| `parties[].normal` | The partner's normal month. `null` when it has no invoices in the 12 months before |
| `parties[].monthsSeen` | Months with invoices in the 12 months before, 0 to 12 |
| `parties[].difference` | `net` minus `normal`, negative when the month is below normal. `null` when `normal` is `null` |
| `parties[].changePercent` | `net` against `normal`. `null` when `normal` is `null` or 0 |
| `parties[].share` | The partner's net as a percent of `total.net` |
| `parties[].isNew` | `true` when `monthsSeen` is 0 |
| `othersNet` | Net of the partners beyond the 30 listed, `0.00` when there are none |
| `missing` | Partners with invoices in at least 3 of the 12 months before and none in the month, largest `normal` first, at most 5. Deleted partners are left out |

A partner whose month nets to 0 or less, for example because of a credit note, is in neither list.

## Errors

| Status | Code | Meaning |
|---|---|---|
| `402` | `PLAN_LIMIT` | The plan has no reports |
| `403` | | Missing `report.view` |
| `404` | | Company not found |
| `422` | `INVALID_TYPE` | `type` is not `supplier` or `client` |
| `422` | `INVALID_MONTH` | `month` is not `YYYY-MM` with a month from 01 to 12 |
