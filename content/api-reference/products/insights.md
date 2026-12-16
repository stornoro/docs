---
title: Product insights
description: Sales and purchases of one product over the last 12 months.
---

# Product insights

Returns what the company sold and bought under one product, read from the invoice lines linked to it through `productId`. A line that only resembles the product by name is not counted.

```http
GET /api/v1/products/{uuid}/insights
```

Needs `product.view` and `invoice.view`.

## Request

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `uuid` | string | Yes | The UUID of the product |

### Headers

| Header | Type | Required | Description |
|--------|------|----------|-------------|
| `Authorization` | string | Yes | Bearer token for authentication |

## Response

Amounts are net of VAT, in the company currency, converted at the exchange rate of each invoice. Drafts, cancelled and rejected invoices and proformas are left out. Credit notes lower the month they are issued in.

| Field | Type | Description |
|-------|------|-------------|
| `asOf` | string | Date the figures were computed for |
| `currency` | string | Currency of every amount in the response |
| `period` | object | `from` and `to`, the first day of the first and of the last month of the window. The window is 12 months and includes the current one |
| `sales` | object | Outgoing invoices, see below |
| `purchases` | object | Incoming invoices, same shape |

### Fields of `sales` and `purchases`

| Field | Type | Description |
|-------|------|-------------|
| `net` | string | Net amount in the window |
| `invoiceCount` | integer | Distinct invoices in the window |
| `partyCount` | integer | Distinct clients (sales) or suppliers (purchases) in the window |
| `quantities` | array | One `{ unit, quantity }` per unit of measure, largest first. Quantities of different units are never added |
| `averageUnitPrice` | object \| null | `{ amount, currency, unit }`. Null when the lines mix units or currencies |
| `lastInvoiceDate` | string \| null | Issue date of the latest invoice, over all time |
| `allTimeInvoiceCount` | integer | Distinct invoices over all time. Zero on both sides means no line is linked to the product |
| `monthly` | array | 12 entries of `{ month, net, invoiceCount }`, oldest first, zero for empty months |
| `parties` | array | Top 5 partners by net amount: `{ id, name, net, quantity, invoiceCount, share }` |
| `otherParties` | object | `{ count, net }` of the partners below the top 5 |

## Errors

| Status | Description |
|--------|-------------|
| 403 | Missing `product.view` or `invoice.view` |
| 404 | Product not found |
