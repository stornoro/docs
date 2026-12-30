---
title: Export invoices, receipts and payments as SAGA XML
description: Single-file SAGA XML exports for outgoing invoices, receipts (incasari) and supplier payments (plati)
---

# Export invoices, receipts and payments as SAGA XML

Three GET endpoints that return one SAGA XML file each — handy when SAGA only needs that single import file (no ZIP, no master data). For a full SAGA bundle (clients, suppliers, products, invoices, receipts, payments) use [`POST /accounting-export/zip`](/api-reference/accounting-export/zip).

## Endpoints

```
GET /api/v1/invoices/export/saga-xml
GET /api/v1/invoices/export/receipts-saga-xml
GET /api/v1/invoices/export/payments-saga-xml
```

| Endpoint | Returns | Root element |
|----------|---------|--------------|
| `/invoices/export/saga-xml` | Invoices issued in the period; cancelled invoices are left out. Accepts the invoice list filters, except `status`, `sort` and `order`, which are ignored. | `<Facturi>` |
| `/invoices/export/receipts-saga-xml` | Receipts (incasari) on **outgoing** invoices, by payment date. | `<Incasari>` |
| `/invoices/export/payments-saga-xml` | Payments (plati) on **incoming** invoices, by payment date. | `<Plati>` |

Export needs the Starter plan or higher. On a plan without it the request is refused with `402` and `{"error": "Export is not available on your plan.", "code": "PLAN_LIMIT"}`.

## Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `Authorization` | string | Yes | Bearer token for authentication |
| `X-Company` | string | Yes | Company UUID to scope the request |

## Query parameters (all three)

| Name | Default | Description |
|------|---------|-------------|
| `dateFrom` | — | Start of the period, `YYYY-MM-DD`. Invoices are filtered on the issue date, receipts and payments on the payment date. |
| `dateTo` | — | End of the period, `YYYY-MM-DD`, inclusive. |

`from` / `to` are accepted as aliases. Always pass a period: without one the endpoint serializes the company's whole history in a single response, which is slow and may exceed the server's memory limit on large accounts. The invoice endpoint also accepts the other invoice list filters (`direction`, `clientId`, `search`, …).

## Query parameters (receipts and payments)

Both `*-saga-xml` payment endpoints accept per-export chart-of-accounts overrides. When omitted, the company’s stored SAGA settings are used (see [accounting export settings](/api-reference/accounting-export/settings)).

| Name | Default | Description |
|------|---------|-------------|
| `currency` | — | Optional ISO 4217 filter (`RON`, `USD`, `EUR`, …). When set, only payments in that currency are exported, the file name is suffixed with `_<CCY>`, and the per-currency overrides from `saga.currencyAccounts.<CCY>` are applied on top of the RON defaults. When omitted, all payments are bundled in a single file with the RON account map (legacy behaviour — use the ZIP endpoint for clean per-currency splitting). |
| `accountCash` | stored setting / `5311` | Cont used for `cash` (TipDocument `Chitanta`). |
| `accountBank` | stored setting / `5121` | Cont used for `bank_transfer` (TipDocument `OP`). |
| `accountCard` | stored setting / `5125.2` | Cont used for `card` (TipDocument `Card`). SAGA requires a leaf analytic — `5125` alone is not postable. |

## Example

```bash
curl -G 'https://api.storno.ro/api/v1/invoices/export/receipts-saga-xml' \
  -H 'Authorization: Bearer <TOKEN>' \
  -H 'X-Company: <COMPANY_UUID>' \
  --data-urlencode 'dateFrom=2026-09-01' \
  --data-urlencode 'dateTo=2026-09-30' \
  --data-urlencode 'accountCard=5125.2' \
  -o incasari.xml
```

## Response

```http
Content-Type: application/xml; charset=UTF-8
Content-Disposition: attachment; filename="i_<DD-MM-YYYY>_<DD-MM-YYYY>[_<CCY>].xml"
```

The file name is a lowercase prefix (`f` for invoices, `i` for receipts, `p` for payments), the first and last date found in the exported documents (both today when nothing matches), and the currency when the `currency` filter is used. Body is the SAGA XML file.

## CodFiscal handling

For card receipts (`TipDocument=Card`), `<CodFiscal>` is emitted empty — SAGA reconciles card flows through the merchant aggregator account. For cash and bank transfers, `<CodFiscal>` is emitted only when the partner has a Romanian CIF/CUI (digits, optional `RO` prefix). Foreign VAT codes (e.g. `DE...`, `BG...`) and internal client IDs are dropped to keep SAGA from rejecting the import line.
