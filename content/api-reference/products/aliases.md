---
title: Product aliases and split
description: The invoice line texts grouped under a product, and how to move one of them to a product of its own.
---

# Product aliases and split

A line that names a product by id, or carries the code of an existing product, goes to that product. Otherwise Storno finds the product from the line text, and never picks a product whose code differs from the line's. Lines whose text differs only by the billed period (a month name, a month and year, a date range, a quarter) go to one product, so a monthly subscription stays one product. Each distinct text is kept as an alias of the product. When the product was named automatically and a second text joins it, it is renamed to the common part of the texts; a name set by hand is never changed.

These endpoints list the aliases of a product and split one of them off when the grouping was wrong.

## Automatic product codes

A product without a code gets one automatically when a second line text joins it and every line that points at it is on a received invoice. The code is `A` followed by a number of at least four digits, sequential per company (`A0001`, `A0002`, and past `A9999` simply longer). Numbers are never reused, and a number some product already uses as its code is skipped. A product that is on any outgoing document (invoice, proforma, delivery note, receipt or recurring template) gets no code, since the code would be copied onto new documents. An automatic code is an ordinary code afterwards: you can edit or clear it, and a cleared code is not given again. A split leaves the code on the original product.

## List aliases

```http
GET /api/v1/products/{uuid}/aliases
```

Needs `product.view`.

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `uuid` | string | Yes | The UUID of the product |

### Response

| Field | Type | Description |
|-------|------|-------------|
| `data` | array | The aliases of the product, most recently invoiced first |

### Fields of an alias

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Alias UUID |
| `name` | string | The exact line text, up to 255 characters |
| `unitOfMeasure` | string | Unit of the lines with this text |
| `origin` | string | Who tied the text to the product: `rule` (automatic grouping) or `manual` (a split, or an accepted [grouping suggestion](/api-reference/products/grouping-suggestions)) |
| `locked` | boolean | `true` after a split: the text stays on this product and is not grouped again |
| `lineCount` | integer | Invoice lines of this product with exactly this text and unit |
| `firstSeenAt` | string | Earliest issue date among those lines, `YYYY-MM-DD` (the date the alias was recorded when there are none) |
| `lastSeenAt` | string | Latest issue date among those lines, `YYYY-MM-DD` |

### Example Response

```json
{
  "data": [
    {
      "id": "0193b2f4-7c1e-7a51-9d2a-5f0c3e8a1b44",
      "name": "Ab. Cablu TV cf. 4000000001 din 15.03.2023 af. 01.11.2026 - 30.11.2026",
      "unitOfMeasure": "luna",
      "origin": "rule",
      "locked": false,
      "lineCount": 1,
      "firstSeenAt": "2026-12-02",
      "lastSeenAt": "2026-12-02"
    },
    {
      "id": "0193b2f4-7c1e-7a51-9d2a-5f0c3e8a1b45",
      "name": "Ab. Cablu TV cf. 4000000001 din 15.03.2023 af. 01.10.2026 - 31.10.2026",
      "unitOfMeasure": "luna",
      "origin": "rule",
      "locked": false,
      "lineCount": 1,
      "firstSeenAt": "2026-11-03",
      "lastSeenAt": "2026-11-03"
    }
  ]
}
```

## Split an alias

```http
POST /api/v1/products/{uuid}/aliases/{aliasId}/split
```

Needs `product.edit`. No request body.

Creates a new product named after the alias, with the unit of the alias and the price and VAT of the latest invoice line with that text (the original product's values when there is none). Currency, type and usage are copied from the original product. Then it:

- leaves the code on the original product; the new product has none;
- moves every invoice, proforma, recurring invoice, delivery note and receipt line of the original product whose text and unit equal the alias to the new product (line texts are not changed);
- moves what a supplier was remembered to call the product by that exact text;
- locks the alias on the new product, so later lines with that text go to the new product and are not grouped again.

### Response

`201` with:

| Field | Type | Description |
|-------|------|-------------|
| `product` | object | The new product, in the shape of [Get product](/api-reference/products/get) |
| `movedLines` | integer | Invoice lines moved to the new product |

## Errors

| Status Code | Description |
|-------------|-------------|
| 401 | Invalid or missing authentication token |
| 403 | Permission denied |
| 404 | Product or alias not found, or the alias belongs to another product |
| 422 | The product has a single alias, so there is nothing to split |

Error responses have the form `{"error": "message"}`.

## Related Endpoints

- [List products](/api-reference/products/list)
- [Product invoice lines](/api-reference/products/lines)
- [Product grouping suggestions](/api-reference/products/grouping-suggestions)
