---
title: Send the reminder backlog
description: Count or email the overdue invoices that passed a reminder step before the daily run could send it
---

# Send the reminder backlog

The daily run of the [overdue reminders](/concepts/overdue-reminders) sends a step on its day or up to 2 days late. An invoice that was already further past a step when the reminders were turned on, or that arrived through an import, never gets that step. Those invoices are the backlog.

This call counts the backlog or emails it. Each client gets one email that lists all of their backlog invoices, with the statement PDF attached. Nothing is sent unless you call it.

```http
POST /api/v1/companies/{uuid}/overdue-reminders/backlog
```

## Request

### Path Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `uuid` | string | Yes | The UUID of the company |

### Headers

| Header | Type | Required | Description |
|--------|------|----------|-------------|
| `Authorization` | string | Yes | Bearer token for authentication |

### Body Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `dryRun` | boolean | No | `true` counts what would be sent and sends nothing. Default `false` |

## Which invoices are in the backlog

An invoice is in the backlog when it qualifies for reminders (outgoing, issued, with a balance, neither it nor its client excluded, client with an email address that has not unsubscribed) and the latest step it has passed was never sent and is more than 2 days old.

After a send, each invoice is marked with the step it missed in `lastOverdueReminderDays`. A second call therefore sends nothing for it, and the daily run continues with the later steps. With the default steps, an invoice 10 days overdue is marked with the 7-day step and still gets the 14-day step from the daily run.

## Example Request

```bash
curl -X POST "https://api.storno.ro/api/v1/companies/9f4a1c2e-.../overdue-reminders/backlog" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"dryRun": true}'
```

## Response

```json
{
  "dryRun": true,
  "clients": 2,
  "invoices": 8,
  "sent": 2,
  "failed": 0,
  "skipped": { "client_excluded": 1 },
  "stoppedReason": null,
  "results": [
    {
      "clientId": "5c1d0a7e-...",
      "clientName": "Exemplu SRL",
      "email": "contabilitate@example.com",
      "invoices": 5,
      "balance": "12400.00",
      "currency": "RON",
      "status": "would_send",
      "reason": null
    }
  ]
}
```

| Field | Description |
|-------|-------------|
| `clients` | Clients with at least one backlog invoice |
| `invoices` | Backlog invoices across those clients |
| `sent` | Emails sent, or emails that would be sent on a dry run |
| `failed` | Emails that could not be sent |
| `skipped` | Invoices left out, counted by reason: `invoice_excluded`, `client_excluded`, `no_email`, `unsubscribed` |
| `stoppedReason` | Set when the plan or the daily email limit stopped the send part-way. The remaining clients have `status` `skipped` and stay in the backlog |
| `results[].status` | `would_send`, `sent`, `failed` or `skipped` |

The emails are statement emails: they appear in the email log with category `statement` and count toward the plan's daily limit of document emails.

## Errors

| Status | Description |
|--------|-------------|
| `400` | `dryRun` is not `true` or `false` |
| `402` | The plan does not include email sending (not checked on a dry run) |
| `403` | Missing `COMPANY_EDIT` permission |
| `404` | Company not found |
| `409` | Another send for this company is still running (`ALREADY_RUNNING`) |
| `422` | The reminders are off for the company (`REMINDERS_OFF`) |
