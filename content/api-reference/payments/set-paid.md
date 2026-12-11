---
title: Mark invoice paid or unpaid
description: Settle the remaining balance of one invoice, or remove its payments.
---

# Mark invoice paid or unpaid

Marks one invoice as paid in full, or removes its payments. It is the single-invoice form of the bulk mark-paid and mark-unpaid actions. To record a partial payment, use [Record invoice payment](/api-reference/payments/create).

```http
PATCH /api/v1/invoices/{uuid}/payment
```

Available from 2.7.70. Mobile app builds up to 1.7.0 call this route and got `404` from older servers.

## Request

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `uuid` | string | Yes | The UUID of the invoice |

### Headers

| Header | Type | Required | Description |
|--------|------|----------|-------------|
| `Authorization` | string | Yes | Bearer token for authentication |
| `Content-Type` | string | Yes | Must be `application/json` |

### Body Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `paid` | boolean | Yes | `true` records one payment for the remaining `balance`. `false` deletes every payment on the invoice |
| `paidAt` | string | No | Payment date (ISO 8601), used with `paid: true`. Defaults to the current date and time |
| `paymentMethod` | string | No | Payment method, used with `paid: true`. Defaults to `bank_transfer`. `transfer` is stored as `bank_transfer` |

## Response

Returns `200 OK` with the invoice, in the same shape as [Get invoice](/api-reference/invoices/get), with `amountPaid`, `balance` and `paidAt` updated.

The call is idempotent. `paid: true` on an invoice with no balance left, and `paid: false` on an invoice with no payments, change nothing and return `200` with the invoice as it is.

An invoice with a negative total (a storno or credit note) is settled directly: `amountPaid` is set to the total and no payment record is created.

## Errors

| Status | Cause |
|--------|-------|
| `400` | `paid` is missing or not a boolean, or `paidAt` is not a date |
| `401` | Missing or invalid token |
| `403` | The user lacks the permission to record payments (`paid: true`) or to delete them (`paid: false`) |
| `404` | Invoice not found |
| `422` | The payment could not be recorded, with the reason in `error` |

## Example

```bash
curl -X PATCH https://api.storno.ro/api/v1/invoices/0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b/payment \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"paid": true, "paidAt": "2026-12-11", "paymentMethod": "bank_transfer"}'
```
