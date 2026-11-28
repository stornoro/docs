---
title: Global search
description: Search invoices, proforma invoices, clients, suppliers and products of a company in one request
method: GET
endpoint: /api/v1/search
---

# Global search

Finds records of the company across five kinds at once. The web app uses it for the Cmd+K search. The MCP tool is `search`.

## Request

```
GET /api/v1/search?q=exemplu%2012345678
```

Takes the company from `X-Company`.

| Name | Type | Default | Description |
|------|------|---------|-------------|
| `q` | string | - | Search text. Fewer than 2 characters returns empty groups |
| `types` | string | all | Comma-separated subset of `invoices`, `proformas`, `clients`, `suppliers`, `products` |
| `limit` | integer | 5 | Results per group, at most 20 |

The text is split into words and every word must match, in any order. See [how list searches match](#how-text-is-matched).

## Response

```json
{
  "query": "RO12345678",
  "groups": {
    "invoices": [
      { "type": "invoice", "id": "…", "title": "FACT0042", "subtitle": "121.00 RON · Exemplu SRL", "status": "issued", "date": "2026-11-20", "href": "/invoices/…", "direction": "outgoing" }
    ],
    "proformas": [
      { "type": "proforma", "id": "…", "title": "PF0007", "subtitle": "500.00 RON · Exemplu SRL", "status": "draft", "date": "2026-11-02", "href": "/proforma-invoices/…" }
    ],
    "clients": [
      { "type": "client", "id": "…", "title": "Exemplu SRL", "subtitle": "12345678 · Bucuresti", "status": null, "date": null, "href": "/clients/…" }
    ],
    "suppliers": [
      { "type": "supplier", "id": "…", "title": "Furnizor Exemplu SRL", "subtitle": "87654321 · Cluj-Napoca", "status": null, "date": null, "href": "/suppliers/…" }
    ],
    "products": [
      { "type": "product", "id": "…", "title": "Servicii consultanta", "subtitle": "SRV-01", "status": null, "date": null, "href": "/products/…" }
    ]
  },
  "total": 5
}
```

`total` counts the items returned. Invoices and proforma invoices come newest first, clients, suppliers and products by name. An invoice without a number has the title `draft`. `href` is the page of the record in the web app.

A group the caller may not read is left out of `groups`: `invoices` and `proformas` need `invoice.view`, `clients` and `suppliers` need `client.view`, `products` needs `product.view`.

## Example

```bash
curl -G "https://api.storno.ro/api/v1/search" \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Company: $COMPANY_UUID" \
  --data-urlencode "q=exemplu 12345678" \
  --data-urlencode "types=clients,invoices" \
  --data-urlencode "limit=5"
```

## How text is matched

The `search` parameter of the invoice, proforma invoice, delivery note, receipt, recurring invoice, client, supplier and product lists, of the e-Factura sync list and of this endpoint works the same way.

- The text is split into words, at most 6. A row matches when every word appears in at least one of the searched columns, so word order does not matter and a name and a tax id can be combined (`exemplu 12345678`).
- A tax id typed with the country prefix (`RO12345678` or `RO 12345678`) is searched as its digits, so it matches both the stored CUI and the VAT code.
- Leading and trailing spaces are ignored. `%` and `_` match literally.

| Endpoint | Columns searched |
|---|---|
| Invoices | number, sender name, receiver name, sender CIF, receiver CIF, and the linked client's name, CUI, CNP and VAT code |
| Proforma invoices, delivery notes | number, and the client's name, CUI, CNP and VAT code |
| Receipts | number, customer name, customer CIF, fiscal number, and the client's name, CUI, CNP and VAT code |
| Recurring invoices | reference, and the client's name, CUI, CNP and VAT code |
| Clients | name, CUI, CNP, VAT code, email, ID number, registration number, client code, contact person |
| Suppliers | name, CIF, VAT code, email, registration number |
| Products | name, code |

## Large companies

A company with 20,000 invoices or more has its invoice list and the `invoices` group of this endpoint searched through indexes, because scanning that many invoices for a text takes seconds. Each word is matched against:

- the clients and suppliers it appears in (name, CUI, CNP, VAT code), then their invoices;
- invoice numbers that start or end with it (`FACT00` and `0042` both find `FACT0042`);
- the tax ids written on the invoice that start with it, when the word is all digits.

Two things are not found this way: a word from the middle of an invoice number, and a name on an invoice that has no linked client or supplier.

A text that matches more than 300 clients or suppliers, such as `srl`, matches most invoices. The invoice list then returns the newest matches, stops counting at 1,000 (`"total": 1000, "totalCapped": true`) and returns `"totals": null`. Add a word, a tax id or a number to get an exact count and totals.

Self-hosted instances can move the threshold with `INVOICE_SEARCH_INDEXED_FROM` (default `20000`, `0` searches every company through indexes).
