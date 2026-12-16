---
title: Product invoice lines
description: The invoice lines linked to a product, newest first.
---

# Product invoice lines

Lists the invoice lines linked to one product, over all time, newest invoice first. Drafts, cancelled and rejected invoices and proformas are left out, the same as in [product insights](/api-reference/products/insights).

```http
GET /api/v1/products/{uuid}/lines
```

Needs `product.view` and `invoice.view`.

## Request

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `uuid` | string | Yes | The UUID of the product |

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page` | integer | No | Page number, from 1 |
| `limit` | integer | No | Lines per page |
| `direction` | string | No | `outgoing` or `incoming` |
| `search` | string | No | Matches the invoice number, the partner name or the line description |

### Headers

| Header | Type | Required | Description |
|--------|------|----------|-------------|
| `Authorization` | string | Yes | Bearer token for authentication |

## Response

| Field | Type | Description |
|-------|------|-------------|
| `data` | array | The lines of this page |
| `total` | integer | Lines that match |
| `documents` | integer | Distinct invoices that match |
| `page` | integer | Current page |
| `limit` | integer | Lines per page |

### Fields of a line

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Line UUID |
| `invoiceId` | string | Invoice UUID |
| `number` | string \| null | Invoice number |
| `issueDate` | string \| null | Issue date, `YYYY-MM-DD` |
| `direction` | string | `outgoing` or `incoming` |
| `status` | string | Invoice status |
| `paid` | boolean | Whether the invoice is paid |
| `partyId` | string \| null | Client UUID for outgoing, supplier UUID for incoming |
| `partyName` | string \| null | Partner name |
| `description` | string | Line description as written on the invoice |
| `quantity` | number | Quantity, negative on credit notes |
| `unit` | string | Unit of measure |
| `unitPrice` | string | Unit price in the invoice currency |
| `lineTotal` | string | Net line amount in the invoice currency |
| `currency` | string | Invoice currency |

## Errors

| Status | Description |
|--------|-------------|
| 403 | Missing `product.view` or `invoice.view` |
| 404 | Product not found |
