---
title: Product grouping suggestions
description: Products an AI review said are one product and did not merge on its own, and how to merge them or keep them apart.
---

# Product grouping suggestions

The automatic grouping joins invoice lines whose text differs only by the billed period. Lines worded differently for the same thing stay separate products, for example `Ab. Cablu TV, mentenanta si alte servicii cf. 4000000001` next to an older `Ab. Cablu TV, mentenanta, servicii accesorii si asociate cf. 4000000001`. An optional AI review finds those, and gives a category to products that have none. It runs only when the instance operator starts it (`app:products:ai-group`) and only with an AI provider configured (see [environment variables](/getting-started/environment-variables#ai-product-grouping)).

Storno checks every group the model proposes before it merges anything. It merges a group on its own only when all of these hold:

- every product belongs to the company and is not deleted;
- no two products have different codes;
- the products have the same unit of measure and the same VAT rate;
- they were billed by the same suppliers, or some of them were never billed by a supplier;
- none was split off by hand from another product;
- the automatic grouping would merge them too: none was created by hand or by an import, and none has a category, description, colour, NC code, CPV code or SGR amount different from the product that is kept;
- the model's confidence is 0.9 or more.

Merged groups behave like the automatic grouping: the lines move to one product, the others are deleted, and their texts are listed as [aliases](/api-reference/products/aliases) with origin `ai`. A product named automatically takes the name the model proposed; a name set by hand is kept. A wrong merge is undone with a split.

A group that fails one of the last five checks becomes a suggestion, listed by these endpoints with the reason it was not merged. A group that fails one of the first two is dropped, because nobody can merge those products.

## What the model receives

For each active product: its id, name, up to 5 other invoice line texts grouped under it, unit, VAT rate, default price, currency, code, whether it appears on documents the company issued, up to 3 names of the suppliers that billed it, and its category name. Also the names of the company's categories.

The model does not receive client names, invoice numbers, tax ids (CUI/CIF) or invoice amounts.

## List open suggestions

```http
GET /api/v1/products/grouping-suggestions
```

Needs `product.view`. Uses the `X-Company` header like the other product endpoints.

Returns up to 50 open suggestions, highest confidence first. A suggestion whose products were deleted until fewer than two remain is left out.

### Response

| Field | Type | Description |
|-------|------|-------------|
| `data` | array | The open suggestions |

### Fields of a suggestion

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Suggestion UUID |
| `proposedName` | string | The name the model proposed for the merged product |
| `confidence` | number | The model's confidence, from 0 to 1 |
| `reason` | string | The model's reason, in English |
| `notAppliedReason` | string | Why Storno did not merge them on its own, for example `different units (buc, luna)` or `confidence 0.85 below 0.9` |
| `origin` | string | Who proposed it: `ai` |
| `status` | string | `open` |
| `createdAt` | string | ISO 8601 date and time |
| `products` | array | The products that still exist: `id`, `name`, `code` (or null) and `unitOfMeasure` |

### Example Response

```json
{
  "data": [
    {
      "id": "0193b2f4-7c1e-7a51-9d2a-5f0c3e8a1b50",
      "proposedName": "Refacturare utilități",
      "confidence": 0.85,
      "reason": "Monthly re-invoicing of utilities; only the month and the amounts differ.",
      "notAppliedReason": "confidence 0.85 below 0.9",
      "origin": "ai",
      "status": "open",
      "createdAt": "2026-12-16T03:10:00+02:00",
      "products": [
        { "id": "0193b2f4-7c1e-7a51-9d2a-5f0c3e8a1b51", "name": "Refacturare utilitati Septembrie 2026 (Tele 51,20; Gazul 40,10 + 2,05)", "code": null, "unitOfMeasure": "buc" },
        { "id": "0193b2f4-7c1e-7a51-9d2a-5f0c3e8a1b52", "name": "Refacturare utilitati Octombrie 2026 (Tele 52,30; Gazul 44,75)", "code": null, "unitOfMeasure": "buc" }
      ]
    }
  ]
}
```

## Accept a suggestion

```http
POST /api/v1/products/grouping-suggestions/{id}/accept
```

Needs `product.edit`. No request body.

Merges the products of the suggestion that still exist. It checks again that they belong to the company, are not deleted and do not have different codes; those three can never be overridden. The other checks are not repeated, since you decided. The product kept is chosen as in the automatic grouping (the one with a code, then one you created or gave a category or description, then the one with the most invoice lines, then the oldest). It takes the proposed name only if it was named automatically, and it may get an automatic code as described under [automatic product codes](/api-reference/products/aliases#automatic-product-codes). The moved aliases get origin `manual`.

### Response

| Field | Type | Description |
|-------|------|-------------|
| `productId` | string | The product kept |
| `mergedProductIds` | array | The products merged into it and deleted |
| `name` | string or null | The new name, or null when the name did not change |
| `code` | string or null | The automatic code given, or null |

## Dismiss a suggestion

```http
POST /api/v1/products/grouping-suggestions/{id}/dismiss
```

Needs `product.edit`. No request body.

Records that the products are different. Later reviews do not propose this set again, nor a larger set that contains it. Returns the suggestion with `status` `dismissed`.

## Errors

| Status Code | Description |
|-------------|-------------|
| 401 | Invalid or missing authentication token |
| 403 | Permission denied |
| 404 | Company or suggestion not found |
| 409 | The suggestion was already accepted or dismissed |
| 422 | The products can no longer be merged: fewer than two still exist, or they have different codes |

Error responses have the form `{"error": "message"}`.

## Related Endpoints

- [Product aliases and split](/api-reference/products/aliases)
- [List products](/api-reference/products/list)
