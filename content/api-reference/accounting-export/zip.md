---
title: Accounting export ZIP (SAGA)
description: Export SAGA-compatible XML files (clients, suppliers, products, invoices, receipts, payments) as a single ZIP archive
---

# Accounting export ZIP

Builds a SAGA-compatible XML bundle (clients, suppliers, products, invoices, receipts, payments) and streams it back as a single ZIP archive. The response is the binary ZIP — no async job, no follow-up download endpoint.

```
POST /api/v1/accounting-export/zip
```

Export needs the Starter plan or higher. On a plan without it the request is refused with `402` and `{"error": "Export is not available on your plan.", "code": "PLAN_LIMIT"}`.

## Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `Authorization` | string | Yes | Bearer token for authentication |
| `X-Company` | string | Yes | Company UUID to scope the request |
| `Content-Type` | string | Yes | Must be `application/json` |

## Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `target` | string | No | Default `saga`. Only `saga` is supported. `winmentor` and `ciel` are accepted values but answer 400, and any other value answers 400. |
| `dateFrom` | string | No | ISO date (`YYYY-MM-DD`) — start of the invoices/receipts/payments window. |
| `dateTo` | string | No | ISO date (`YYYY-MM-DD`) — end of the window. |
| `options` | object | No | Per-target options (see below). |

### SAGA options

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| `includeDiscount` | boolean | `false` | Emit invoice-level `<FacturaDiscount>` in `<Antet>` when the invoice has a positive discount. |
| `exportAccounts` | boolean | `true` | Also emit `conturi_cli_*.xml` and `conturi_frn_*.xml` (account assignment files). |
| `exportBnr` | boolean | `false` | Include `curs_bnr_*.xml` with the current BNR FX rates. |
| `accounts` | object | — | Per-export chart-of-accounts overrides. Missing keys fall back to the company’s stored SAGA settings; explicit values win for this export only. |
| `currencyAccounts` | object | — | Per-currency overrides for foreign-currency receipts/payments. Each key is an upper-case ISO 4217 code (`USD`, `EUR`, …) and maps to `{ cash, bank, card }`. Merged on top of the stored `saga.currencyAccounts` setting. |

### `options.accounts`

| Field | Default (stored setting) | Description |
|-------|--------------------------|-------------|
| `cash` | `5311` | Account used for cash receipts and cash supplier payments. |
| `bank` | `5121` | Account used for bank transfers (OP). |
| `card` | `5125.2` | Card analytic. **SAGA rejects a synthetic `5125`** — always use a leaf analytic such as `5125.2`. |
| `clients` | `4111` | Used inside `conturi_cli_*.xml` when `exportAccounts` is true. |
| `suppliers` | `4011` | Used inside `conturi_frn_*.xml` when `exportAccounts` is true. |

### `options.currencyAccounts`

Map keyed by currency code:

```json
"currencyAccounts": {
  "USD": { "cash": "5314", "bank": "5124", "card": "5125.1" },
  "EUR": { "cash": "",     "bank": "",     "card": "5125.3" }
}
```

Any individual field left empty falls back to the corresponding RON default (`accounts.cash` / `accounts.bank` / `accounts.card`). The map is merged on top of the stored `saga.currencyAccounts` setting, so per-export overrides only need to send the keys that change.

### Per-currency file splitting

When receipts (or payments) span multiple currencies, the exporter splits them into one SAGA XML file per currency and uses the matching account map:

- All-RON receipts → `i_<range>.xml`.
- Mixed RON/USD → `i_<range>_RON.xml` + `i_<range>_USD.xml`.

Same rule for `p_<range>*.xml`. `<range>` is the first and last payment date in the file as `dd-mm-yyyy_dd-mm-yyyy`. This is necessary because SAGA’s `<Suma>` element has no currency tag — a single file is always imported under one currency analytic.

## Example request

```bash
curl -X POST 'https://api.storno.ro/api/v1/accounting-export/zip' \
  -H 'Authorization: Bearer <TOKEN>' \
  -H 'X-Company: <COMPANY_UUID>' \
  -H 'Content-Type: application/json' \
  --output saga-export.zip \
  -d '{
    "target": "saga",
    "dateFrom": "2026-04-01",
    "dateTo":   "2026-04-30",
    "options": {
      "includeDiscount": false,
      "exportAccounts":  true,
      "exportBnr":       false,
      "accounts": {
        "cash":      "5311",
        "bank":      "5121",
        "card":      "5125.2",
        "clients":   "4111",
        "suppliers": "4011"
      }
    }
  }'
```

## Response

Returns the ZIP archive directly:

```http
Content-Type: application/zip
Content-Disposition: attachment; filename="saga-export_<CIF>_<DD_MM_YYYY>.zip"
```

The archive contains the files below. `<date>` is the day of the export as `dd_mm_yyyy`.

- `cli_<date>.xml` — clients
- `frn_<date>.xml` — suppliers
- `art_<date>.xml` — products
- `f_<range>.xml` — outgoing invoices, `<range>` being the first and last invoice issue date as `dd-mm-yyyy_dd-mm-yyyy`
- `i_<range>.xml` — receipts (incasari) on outgoing invoices (or `i_<range>_<CCY>.xml` per currency when receipts span multiple currencies)
- `p_<range>.xml` — payments (plati) on incoming invoices (or `p_<range>_<CCY>.xml` per currency)
- `conturi_cli_<date>.xml`, `conturi_frn_<date>.xml` — when `exportAccounts=true`
- `curs_bnr_<date>.xml` — when `exportBnr=true`

## Errors

| Status | Description |
|--------|-------------|
| 400 | `target` is not `saga`, `winmentor` or `ciel`, or is `winmentor` or `ciel` (not available yet) |
| 402 | Export is not available on the plan (`PLAN_LIMIT`, Starter or higher) |
| 403 | The caller lacks the `export.data` permission |
| 404 | Company not found |

## Notes on SAGA partner matching

For card receipts/payments (`TipDocument=Card`), `<CodFiscal>` is always emitted empty — SAGA matches card flows through the merchant aggregator account, not a partner CIF. For cash and bank transfers, `<CodFiscal>` is emitted only when the invoice partner has a Romanian CIF/CUI (digits, with the optional `RO` prefix stripped). Foreign VAT identifiers (e.g. `DE...`, `BG...`, `FR...`) and internal client IDs are dropped to avoid SAGA rejecting the import line.

## Settings endpoints

The default chart-of-accounts is stored per company at:

- `GET /api/v1/accounting-export/settings`
- `PUT /api/v1/accounting-export/settings`

Use `options.accounts` here when you need to override those defaults for a single export without persisting a change.
