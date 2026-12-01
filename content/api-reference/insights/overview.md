---
title: Insights
description: Summaries of a client, a supplier, one invoice, the month's purchases and the month against normal, read from monthly summary tables
---

# Insights

Insights answer questions an owner asks on a record: how late does this client pay, what do we buy from this supplier, is this invoice higher than usual, why did purchases grow this month, who cost more than usual. There are five endpoints.

| Endpoint | Page | MCP tool |
|---|---|---|
| `GET /api/v1/clients/{uuid}/insights` | [Client](/api-reference/insights/client) | `clients_insights` |
| `GET /api/v1/suppliers/{uuid}/insights` | [Supplier](/api-reference/insights/supplier) | `suppliers_insights` |
| `GET /api/v1/invoices/{uuid}/insights` | [Invoice](/api-reference/insights/invoice) | `invoices_insights` |
| `GET /api/v1/reports/expenses` | [Expenses report](/api-reference/insights/expenses) | `reports_expenses` |
| `GET /api/v1/reports/vs-normal` | [Month against normal](/api-reference/insights/vs-normal) | `reports_vs_normal` |

All five are read-only.

## Which invoices count

Issued invoices feed the client insights, received invoices feed the supplier insights and the expenses report. The month against normal report reads received invoices for `type=supplier` and issued invoices for `type=client`. Drafts, cancelled invoices, rejected invoices, deleted invoices and proforma invoices are left out. An invoice counts in the month of its issue date.

## The window

Client and supplier insights cover the last 12 months by issue date, the current month included. `period` in the response gives the first and last month. `monthly` always has 12 entries, with `0.00` and `invoiceCount` 0 for a month without invoices. The expenses report uses the 12 months that end at the requested month. The month against normal report compares the requested month with the 12 months before it.

## Amounts and percents

- Amounts are net of VAT, in the company's currency, as a string with 2 decimals. Invoices in another currency are converted with the invoice's own rate, or the BNR rate when it has none.
- Balances and due amounts (`payable`, `exposure`, `dueWeek`) include VAT and stay in the invoice currency.
- A percent is `null` when there is no positive base to compare with, so a first purchase never shows an infinite rise.
- An average payment delay needs at least 5 fully paid invoices. Below that `avgDaysLate` is `null` and `paidCount` says how many there are.
- A "usual value" needs at least 5 earlier invoices in the same currency. Below that `differencePercent` is `null`.

## How items are grouped

Suppliers write the billed period into the line description, so one service arrives every month under a new name. Items group lines that differ only by what changes from one invoice to the next:

- HTML leftovers such as `<br>` or `lt;br gt;`
- dates and date ranges
- a month name followed by a year, or `MM.YYYY`

The grouping is not case sensitive and ignores diacritics. The period that was removed is kept as data, which is how a supplier's missing or repeated month is found. Other numbers stay in the name, because a quantity ("500 coli") or a contract number tells two items apart, and merging two different items is worse than missing one merge.

| Description as received | Item |
|---|---|
| `Abonament lunar 01/10/2026 31/10/2026` | `Abonament lunar` |
| `Abonament lunar<br>01/11/2026 30/11/2026` | `Abonament lunar` |
| `Abonament lunar noiembrie 2026` | `Abonament lunar` |
| `Transport 500 coli` | `Transport 500 coli` |

Received lines are grouped per supplier, so the "Transport" of two suppliers stays apart. Issued lines are grouped per company. The unit of measure is part of the identity, so a price per hour is never compared with a price per piece.

In `topItems`, `grouped` is `true` when more than one description was merged, and `samples` lists up to three of them as they arrived.

## How fresh the numbers are

The summaries are updated a few seconds after an invoice is saved, deleted or changed. `updatedAt` is the time of the most recent update of the rows behind the answer. A nightly job at 02:40 rewrites the last two months, which repairs a write that did not trigger an update. An invoice that has just been saved can be missing from the answer for a few seconds.

## Permissions

| Endpoint | Needs |
|---|---|
| Client, supplier | `client.view` and `invoice.view` |
| Invoice | view access to that invoice |
| Expenses, month against normal | `report.view`, and a plan that includes reports |

A record from another company answers `404`.
