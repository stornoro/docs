---
title: Declarations overview
description: What the declarations page shows in one call, the obligations due soon matched with the declarations in Storno, open rejections, the last SPV check, counts per state and the list grouped by reporting period
method: GET
endpoint: /api/v1/declarations/overview
---

# Declarations overview

```
GET /api/v1/declarations/overview
```

Returns, for one company:

- `dueNext`: the [fiscal calendar](/api-reference/fiscal-calendar/overview) obligations due in the next `days` days, each matched with the declarations stored in Storno for the same form and period;
- `rejected`: declarations ANAF rejected that no later accepted filing has replaced;
- `spv`: when Storno last read the company's SPV inbox;
- `counts`: declarations per state for the selected year and form;
- `groups`: the declarations grouped by reporting period, newest first, paged by period so a period is never split across pages.

[List declarations](/api-reference/declarations/list) is unchanged; use it for a flat, filtered list.

A declaration missing from Storno may still have been filed from another program or at the counter. `missing` means "not in Storno", not "not filed". Bring the filings in with the SPV sync or record them with `filedExternally` on [update](/api-reference/declarations/update).

## Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `Authorization` | string | Yes | Bearer token |
| `X-Company` | string | Yes | Company UUID |

Requires the `declaration.view` permission.

## Query Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `from` | string | No | Start date of the due-next window, `YYYY-MM-DD` (default today) |
| `days` | integer | No | Length of the due-next window in days, 1 to 366 (default 14) |
| `type` | string | No | Form filter for `counts` and `groups`, same values as the list `type` filter |
| `year` | integer | No | Year filter for `counts` and `groups` (the declaration's `year`) |
| `state` | string | No | State filter for `groups` only: `draft`, `processing`, `rejected`, `accepted` |
| `page` | integer | No | Page of reporting periods (default 1) |
| `limit` | integer | No | Reporting periods per page, 1 to 24 (default 6) |

`dueNext`, `rejected` and `spv` always cover the whole company and ignore `type`, `year` and `state`.

## States

Every declaration status belongs to one state. The same mapping drives `counts` and the `state` filter.

| State | Statuses |
|-------|----------|
| `draft` | `draft`, `validated`, `queued`, `error` (not at ANAF yet) |
| `processing` | `submitted`, `processing` |
| `rejected` | `rejected` |
| `accepted` | `accepted` |

An obligation in `dueNext` also has the state `missing` (no declaration in Storno for that form and period) or `untracked` (the obligation is not a form Storno holds, such as the annual financial statements or the end of a rental contract).

## How an obligation is matched

A declaration matches an obligation when it has the same form, the same kind of period and the same month, quarter or year. A monthly obligation is not met by a quarterly declaration, and the other way round. The kind of period of a stored declaration is its `periodType`, with these exceptions where the stored value is known to be unreliable:

- D398 is always quarterly;
- an uploaded XML that says `tip_decont="T"`, `tip_D394="T"` or carries a `trimestru` is quarterly;
- a D100 for March, June, September or December is quarterly when the company pays income tax quarterly.

A deadline that belongs to a dosar (C168, the estimated D212) is met only by a declaration of that dosar.

All live declarations for the period count, corrections included. The period takes the most advanced state among them: `accepted`, then `processing`, then `draft`, then `rejected`. `declarationId` is the newest declaration in that state.

Obligations whose deadline has passed are kept (up to 31 days back) while their state is `missing`, `draft` or `rejected`; `daysLeft` is negative for them.

The fiscal calendar endpoint keeps its own `status` field as before: there `filed` includes `processing` and does not look at the period type. Use `state` from this endpoint to tell the two apart.

## Response

```json
{
  "dueNext": {
    "from": "2026-12-16",
    "days": 14,
    "items": [
      {
        "code": "D300",
        "label": "Decont de TVA",
        "dueDate": "2026-12-28",
        "nominalDueDate": "2026-12-25",
        "daysLeft": 12,
        "period": { "year": 2026, "month": 11, "from": "2026-11-01", "to": "2026-11-30" },
        "appliesBecause": "vat_payer",
        "declarationType": "d300",
        "status": "due",
        "state": "draft",
        "declarationId": "0193f0c4-1c2d-7a55-9f43-0c6c1d3b2a10",
        "declarationStatus": "draft"
      }
    ]
  },
  "rejected": [
    {
      "id": "0193c2aa-5b10-7e21-8a7c-3d9f0e4b6c21",
      "type": "d394",
      "period": { "kind": "monthly", "year": 2026, "month": 10, "endMonth": 10 },
      "rejectedAt": "2026-12-02T10:41:00+02:00",
      "dueDate": "2026-11-30",
      "followUp": null
    }
  ],
  "spv": { "lastCheckedAt": "2026-12-16T08:14:00+02:00" },
  "counts": { "all": 35, "draft": 1, "processing": 1, "rejected": 1, "accepted": 32 },
  "groups": [
    {
      "year": 2026,
      "month": 11,
      "expected": { "total": 4, "found": 2, "rejected": 0, "missing": ["D112", "D394"] },
      "items": [
        {
          "id": "0193f0c4-1c2d-7a55-9f43-0c6c1d3b2a10",
          "type": "d300",
          "status": "draft",
          "year": 2026,
          "month": 11,
          "periodType": "monthly",
          "metadata": {},
          "submittedAt": null,
          "acceptedAt": null,
          "companyId": "company-uuid-here",
          "dosarId": null,
          "period": { "kind": "monthly", "year": 2026, "month": 11, "endMonth": 11 },
          "dueDate": "2026-12-28",
          "filedAt": null,
          "registrationNumber": null,
          "uploadIndex": null,
          "hasRecipisa": false,
          "rejectedAt": null
        }
      ]
    }
  ],
  "page": 1,
  "limit": 6,
  "totalPeriods": 11
}
```

## Response Fields

### `dueNext.items[]`

The [fiscal calendar](/api-reference/fiscal-calendar/overview) item with three more fields:

| Field | Type | Description |
|-------|------|-------------|
| `state` | string | `missing`, `draft`, `processing`, `accepted`, `rejected` or `untracked` |
| `declarationId` | string \| null | The matched declaration |
| `declarationStatus` | string \| null | Its status |

### `rejected[]`

A rejected declaration is listed until an accepted declaration for the same form and period is filed at the same time or later (submission time, or creation time when there is none).

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Declaration UUID |
| `type` | string | Form |
| `period` | object | `kind` (`monthly`, `quarterly`, `annual`), `year`, `month` or `quarter`, `endMonth` |
| `rejectedAt` | string \| null | When Storno recorded the rejection (the declaration's last change) |
| `dueDate` | string \| null | Deadline of the form for that period, null for a form the calendar has no rule for |
| `followUp` | object \| null | `id` and `status` of a newer declaration for the same period that is not accepted yet, such as a correction in progress |

### `spv`

`lastCheckedAt` is the last time an SPV inbox listing was read for the company, from the declarations sync or the [SPV inbox sync](/api-reference/spv/sync). `spv` is null when that never happened. A listing covers the last 60 days of SPV messages.

### `groups[]`

A group is the month a reporting period ends: the month itself for a monthly declaration, the last month of the quarter for a quarterly one, December for an annual one.

| Field | Type | Description |
|-------|------|-------------|
| `year`, `month` | integer | The month the periods of the group end |
| `expected` | object \| null | How many of the obligations the calendar expects for periods ending that month have a declaration in Storno: `total`, `found` (any state), `rejected` (found, but the best state is rejected) and the `missing` codes. Restricted to `type` when set. Null when no calendar rule applies. Computed from today's company profile, so for an older period it shows what the company would owe now |
| `items` | array | The declarations of the group, newest first |

Each item is the [list](/api-reference/declarations/list) declaration object plus:

| Field | Type | Description |
|-------|------|-------------|
| `period` | object | As in `rejected[]` |
| `dueDate` | string \| null | Deadline of the form for that period |
| `filedAt` | string \| null | `submittedAt`, or for a declaration brought in from SPV the date of ANAF's message |
| `registrationNumber` | string \| null | ANAF registration number from the receipt |
| `uploadIndex` | string \| null | ANAF upload index of a filing made from Storno |
| `hasRecipisa` | boolean | Whether [the receipt](/api-reference/declarations/download-recipisa) can be downloaded |
| `rejectedAt` | string \| null | For a rejected declaration, as in `rejected[]` |

`page`, `limit` and `totalPeriods` page the groups.

## Errors

| Status Code | Description |
|-------------|-------------|
| 400 | Invalid `from`, `days`, `type`, `year` or `state` |
| 403 | Missing `declaration.view` permission |
| 404 | Company not found |
