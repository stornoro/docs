---
title: Submit Delivery Note to e-Transport
description: Submit an issued delivery note to ANAF's e-Transport system
method: POST
endpoint: /api/v1/delivery-notes/{uuid}/submit-etransport
---

# Submit Delivery Note to e-Transport

Submits an issued delivery note to Romania's ANAF e-Transport system to generate a TTN (Tracked Transport Number) declaration for domestic transport.

The call first checks what can be checked at once: the e-Transport business rules, the generated XML against ANAF's schema and Schematron, and that the company has a usable ANAF token. A delivery note that fails a check is not queued. The answer is still `200` with the delivery note, and the failure is in `etransportStatus` (`validation_failed` or `upload_failed`) and `etransportErrorMessage`.

A delivery note that passes is queued with `etransportStatus = pending`. A background job uploads the XML to ANAF and polls for a UIT (Unique Identification of Transport). The status is updated as the job progresses.

Always read `etransportStatus` from the answer. `200` means the request was handled, not that the notification left.

## Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `Authorization` | string | Yes | Bearer token for authentication |

## Path Parameters

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `uuid` | string | Yes | The UUID of the delivery note to submit |

## Request

No request body required.

```bash {% title="cURL" %}
curl -X POST https://api.storno.ro/api/v1/delivery-notes/950e8400-e29b-41d4-a716-446655440000/submit-etransport \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "X-Company: company-uuid-here"
```

```javascript {% title="JavaScript" %}
const response = await fetch('https://api.storno.ro/api/v1/delivery-notes/950e8400-e29b-41d4-a716-446655440000/submit-etransport', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer YOUR_TOKEN',
    'X-Company': 'company-uuid-here'
  }
});

const data = await response.json();
```

## Response

Returns the delivery note with `etransportSubmittedAt` set to the current time and `etransportStatus` set to `pending` when it was queued, or to `validation_failed` / `upload_failed` when it was stopped by a check. The object has the fields described in [Get delivery note](/api-reference/delivery-notes/get#response); the example is abridged:

```json
{
  "id": "950e8400-e29b-41d4-a716-446655440000",
  "number": "DN0012",
  "client": {
    "id": "750e8400-e29b-41d4-a716-446655440000",
    "name": "Client SRL",
    "cui": "12345678"
  },
  "status": "issued",
  "issueDate": "2026-02-18",
  "currency": "RON",
  "subtotal": "5000.00",
  "vatTotal": "1050.00",
  "total": "6050.00",
  "etransportStatus": "pending",
  "etransportSubmittedAt": "2026-02-18T14:35:00+00:00",
  "etransportUit": null,
  "etransportErrorMessage": null,
  "issuedAt": "2026-02-18T14:30:00+00:00"
}
```

A delivery note stopped by a check, same status code:

```json
{
  "id": "950e8400-e29b-41d4-a716-446655440000",
  "status": "issued",
  "etransportStatus": "validation_failed",
  "etransportSubmittedAt": "2026-02-18T14:35:00+00:00",
  "etransportUit": null,
  "etransportErrorMessage": "[BR-206] Linia 1: codul tarifar (codTarifar) este obligatoriu pentru aceasta operatiune.\n[BR-218] Linia 1: greutatea bruta (greutateBruta) este obligatorie."
}
```

`etransportErrorMessage` holds one reason per line, each prefixed with the rule it broke (`[BR-xxx]` for a business rule, `[XSD]` for the schema).

## State Changes

### etransportStatus transitions

| Transition | When |
|------------|------|
| `null` to `pending` | On the API call, when every check passed |
| `null` to `validation_failed` | On the API call, when a business rule, the XML schema or Schematron refused the delivery note |
| `null` to `upload_failed` | On the API call, when the company has no usable ANAF token |
| `pending` to `uploaded` | The declaration was uploaded to ANAF |
| `uploaded` to `ok` | ANAF accepted the declaration and returned a UIT |
| `uploaded` to `nok` | ANAF rejected the declaration |
| `pending` to `validation_failed` | The same checks, run again by the background job, failed (the delivery note changed while it waited) |
| `pending` to `upload_failed` | ANAF refused the upload; `etransportErrorMessage` holds ANAF's reason |
| `uploaded` to `pending_timeout` | ANAF did not answer within the polling window |

### Fields updated
- `etransportStatus` - `pending`, `validation_failed` or `upload_failed` on the synchronous response
- `etransportSubmittedAt` - set to the current time
- `etransportErrorMessage` - cleared when the delivery note is queued, filled when a check or a later step fails
- `etransportUit` - populated with the UIT string once ANAF returns `ok`

## Validation Rules

### Status requirement
- The delivery note must be in `issued` status. Delivery notes in `draft`, `cancelled` or `converted` status are refused with 422.
- The delivery note must not have `skipEtransport` set.

### Required e-Transport fields
The delivery note needs all mandatory e-Transport fields before submission:

- Vehicle registration number
- Transport route (loading and unloading addresses)
- Declared transport date
- Tariff codes (NC codes) on all lines
- Gross weight per line
- Net weight and value without VAT per line (all operations except DIN and DIE)

If a required field is missing, the answer carries `etransportStatus = validation_failed` with the reasons, and ANAF is not contacted. Call `POST /api/v1/delivery-notes/{uuid}/validate-etransport` beforehand to get the same list without changing the delivery note.

### Partner fiscal code
For national transport (operation type 30) the notification always carries the partner's fiscal code: the client's CUI, the CNP of a person, or `PF` when the client has neither.

### Re-submission
A delivery note can be submitted again only when `etransportStatus` is empty, `validation_failed`, `upload_failed`, `nok` or `pending_timeout`. Any other status (`pending`, `uploaded`, `ok`) is refused with 422.

## Error Codes

Errors have the form `{"error": "message"}`.

| Status Code | Description |
|-------------|-------------|
| 401 | Missing or invalid authentication token |
| 403 | Permission denied (requires the e-Factura submit permission) |
| 404 | Delivery note not found or not in the caller's organization |
| 422 | The delivery note is not `issued`, is marked to skip e-Transport, or was already submitted |

## Best Practices

1. **Check status before submitting**: Confirm `status = issued` and `etransportStatus` is empty or one of the failed statuses before calling this endpoint.
2. **Poll for final status**: After receiving `pending`, poll the delivery note until `etransportStatus` transitions to `ok`, `nok`, `validation_failed`, `upload_failed` or `pending_timeout`.
3. **Fill all e-Transport fields first** — Ensure vehicle number, route, NC tariff codes, and weights are complete before submitting to avoid `validation_failed`.
4. **Handle nok gracefully** — If ANAF returns `nok`, review the error details on the delivery note, correct the data, and resubmit.
5. **Store the UIT** — Once `etransportStatus = ok`, persist the `etransportUit` value; it is required to accompany the physical transport.
