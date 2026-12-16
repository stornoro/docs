---
title: Product grouping suggestions
description: Products an AI review proposed as one product, and how to merge them or keep them apart.
---

# Product grouping suggestions

The automatic grouping joins invoice lines whose text differs only by the billed period. Lines worded differently for the same thing stay separate products, for example `Ab. Cablu TV, mentenanta si alte servicii cf. 4000000001` next to an older `Ab. Cablu TV, mentenanta, servicii accesorii si asociate cf. 4000000001`. An optional AI review finds those, and gives a category to products that have none. It runs only when the instance operator starts it (`app:products:ai-group`) and only with an AI provider configured (see [environment variables](/getting-started/environment-variables#ai-product-grouping)).

The review never merges products. Every group the model proposes becomes a suggestion, and you merge the products (accept) or say they differ (dismiss). Before storing a group, Storno drops it when:

- a product does not belong to the company or is deleted;
- two products have different codes (a code Storno assigned automatically does not count);
- it contains every product of a suggestion you dismissed.

It then records which of these checks the group fails, so you can look closer before merging:

| Code | Meaning |
|------|---------|
| `units` | The products have different units of measure |
| `vat` | The products have different VAT rates |
| `suppliers` | The products were billed by different suppliers (a product never billed by a supplier counts as matching) |
| `split` | One product holds a text that was split off by hand |
| `kept` | One product has data of its own the automatic grouping would not throw away: created by hand or by an import, or a category, description, colour, NC code, CPV code or SGR amount different from the product that is kept |

## What the model receives

For each active product: its id, name, up to 5 other invoice line texts grouped under it, unit, VAT rate, default price, currency, code (left out when Storno assigned it), whether it appears on documents the company issued, up to 3 names of the suppliers that billed it, and its category name. Also the names of the company's categories.

The model does not receive client names, invoice numbers, tax ids (CUI/CIF) or invoice amounts.

## List open suggestions

```http
GET /api/v1/products/grouping-suggestions
```

Needs `product.view`. Uses the `X-Company` header like the other product endpoints.

Returns up to 50 open suggestions: those that fail no check first, then by the model's confidence, highest first. A suggestion whose products were deleted until fewer than two remain is left out.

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
| `checks` | array | The checks the group fails, each `{ "code": "units", "detail": "buc, luna" }`. Empty when it fails none |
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
      "confidence": 0.93,
      "reason": "Monthly re-invoicing of utilities; only the month and the amounts differ.",
      "checks": [],
      "origin": "ai",
      "status": "open",
      "createdAt": "2026-12-16T03:10:00+02:00",
      "products": [
        { "id": "0193b2f4-7c1e-7a51-9d2a-5f0c3e8a1b51", "name": "Refacturare utilitati Septembrie 2026 (Tele 51,20; Gazul 40,10)", "code": null, "unitOfMeasure": "buc" },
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

Merges the products of the suggestion that still exist. It checks again that they belong to the company, are not deleted and do not have different codes; those three can never be overridden. The failed checks listed in `checks` do not block it, since you decided. The product kept is chosen as in the automatic grouping (the one with a code, then one you created or gave a category or description, then the one with the most invoice lines, then the oldest). It takes the proposed name only if it was named automatically, and it may get an automatic code as described under [automatic product codes](/api-reference/products/aliases#automatic-product-codes). The texts of the merged products move to it as [aliases](/api-reference/products/aliases) with origin `manual`. A wrong merge is undone with a split.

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
