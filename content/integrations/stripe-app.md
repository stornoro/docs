---
title: Stripe App
description: Automatically create e-invoices from Stripe payments using the Storno.ro Stripe marketplace app.
---

# Stripe App

The Storno.ro Stripe app brings e-invoicing directly into your Stripe dashboard. Primarily designed for Romanian e-Factura compliance, it automatically creates e-invoices from Stripe payments and submits them to the e-invoice provider, eliminating manual data entry.

Available on the [Stripe App Marketplace](https://marketplace.stripe.com/apps/storno).

## Features

- **Automatic e-invoice creation** from Stripe invoices, payments, and subscriptions
- **Storno reversals** from Stripe refunds — reverse the original invoice with negative quantities (partial refunds reverse proportionally)
- **Customer matching** — links Stripe customers to Storno.ro clients by CIF, email, or name
- **Provider submission** — submit invoices to the e-invoice provider directly from the Stripe dashboard
- **Status tracking** — monitor invoice lifecycle (draft, issued, sent to provider, validated, rejected)
- **Error recovery** — retry rejected invoices with one click
- **Auto mode** — fully automated invoice creation and provider submission

## Dashboard Views

### Home Overview

The main dashboard shows your invoice pipeline at a glance:

- Status counts: validated, in progress, rejected, issued, draft
- Auto mode toggle
- Series by Stripe metadata (see [Invoice series](#invoice-series))
- Tabbed filtering: All, In progress, Errors
- Recent invoices with amounts and status

### Customer Detail

When viewing a Stripe customer, the app shows:

- Matched Storno.ro client details (name, CIF, email, address)
- Customer's invoice history from Storno.ro
- Matching is automatic based on Romanian tax IDs (CIF), EU VAT numbers, email, or name

### Payment Detail

When viewing a Stripe payment, the app shows:

- Payment amount and status
- Linked e-invoices with status visualization
- **Create e-invoice** button if no invoice exists yet
- **Retry at provider** button for rejected invoices
- Provider error details for failed submissions
- A **Refunds** section listing every refund on the payment. For each refund it shows the linked storno invoice, or a **Create storno invoice** button if none exists yet (see [Storno reversal flow](#storno-reversal-flow))

### Stripe Invoice Detail

When viewing a Stripe invoice, the app shows:

- Invoice amount and status
- Linked Storno.ro e-invoice with full status pipeline visualization (Draft → Issued → Sent to provider → Validated)
- **Create e-invoice** button if no linked Storno.ro invoice exists yet
- **Retry at provider** button for rejected invoices

> Refunds are handled from the **Payment Detail** view's Refunds section — Stripe has no dedicated refund page, so the app surfaces refund reversals on the payment.

### Subscription Detail

When viewing a Stripe subscription, the app shows:

- Subscription plan, amount, interval, and status
- A list of all billing cycles (Stripe invoices), each showing the period, amount, Stripe invoice status, and linked Storno.ro invoice status
- **Create e-invoice** button per cycle for cycles that have not yet been invoiced

## Settings

The settings panel shows:

- Connection status badge (connected / disconnected)
- Connected company name and CIF
- User who authorized the connection and when
- Auto mode toggle
- Disconnect button with confirmation step

## Setup

### 1. Install the app

Install the Storno.ro app from the [Stripe App Marketplace](https://marketplace.stripe.com/apps/storno).

### 2. Connect your account

1. Open the app settings in your Stripe dashboard
2. Click **Connect Storno.ro** — the app initiates an OAuth 2.0 device authorization flow and shows a short code with an **Open Storno.ro to authorize** link
3. Click the link to open the Storno.ro consent page, sign in if needed, select the company, and click **Authorize**
4. The app polls Storno.ro and finishes the connection automatically once you approve
5. Authentication tokens are stored securely in Stripe's per-user secret store

### 3. Select a company

During the consent step you choose which Storno.ro company to authorize. The dropdown shows every company accessible to you under the active organization. The authorization is scoped to that single company — to switch to a different company, disconnect and reconnect from the Stripe extension settings.

### 4. Enable auto mode (optional)

Toggle auto mode to automatically create e-invoices and submit them to the e-invoice provider whenever Stripe finalizes an invoice. When disabled, you can create invoices manually from the payment detail view.

## How It Works

### Customer Matching

The app matches Stripe customers to Storno.ro clients using:

1. **Romanian tax IDs** — extracts CIF from Stripe's `tax_ids` field (types: `ro_tin`, `eu_vat` with RO prefix)
2. **Email address** — matches by customer email
3. **Name** — falls back to name matching

When a match is found, the app displays the full client details and invoice history. If no match is found, you can create the client in Storno.ro first.

### Invoice Creation Flow

1. Stripe finalizes an invoice (the `invoice.finalized` webhook)
2. If auto mode is on, the app automatically:
   - Finds the matching Storno.ro client
   - Creates a draft invoice with the line items from Stripe
   - Issues the invoice (generates XML and PDF)
   - Submits to the e-invoice provider
3. When Stripe marks the invoice paid (the `invoice.paid` webhook), the payment is recorded against the e-invoice
4. If auto mode is off, you can trigger creation manually from the payment detail view, the Stripe invoice detail view, or per billing cycle in the subscription detail view

### Amounts

The invoice in Storno.ro has the same total as the Stripe invoice. Each line carries what the customer pays for it in Stripe, with discounts and Stripe taxes in it, as a price that includes VAT. Storno.ro then works out the VAT inside that price from the table below.

- A Stripe invoice of 336.00 RON, for a seller registered for VAT at 21%, becomes 277.69 RON plus 58.31 RON VAT.
- A coupon lowers the lines it applies to.
- A line keeps its quantity when its amount divides evenly. Otherwise it becomes one unit with the full amount, and the Stripe description still names the quantity.
- A payment from `invoice.paid` is recorded with the amount and the date of the Stripe payment.

### Invoice series

An invoice created from Stripe takes the default invoice series of the company. To keep a separate series for each product you sell from one Stripe account, map a Stripe metadata value to a series in the app settings:

1. Enter the metadata key, for example `app`.
2. Next to each series, enter the values that select it, separated by commas. With series `ALF` and `BET`, the value `alpha` can select `ALF` and `beta` can select `BET`.
3. Save.

The value is read from the invoice line first, then from the subscription, then from the invoice itself. Stripe copies the metadata of a subscription onto the lines of its invoices, so a key set on the subscription is enough. Metadata set only on the product is not read.

- Values are compared without regard to upper and lower case.
- An invoice with no value, or with a value that is not mapped, takes the default series.
- A storno invoice created for a refund takes the series of the invoice it reverses.
- Only active invoice series of the connected company can be mapped.

The confirmation shown before "Create e-invoice" follows Auto mode. With Auto mode off, the app creates a draft in Storno.ro: nothing is issued or sent to ANAF until you issue it there, and you can still change its series. With Auto mode on, the invoice is issued and sent.

### VAT and customers outside Romania

The VAT on an invoice created from Stripe follows the company connected in Storno.ro and the customer's country:

| Seller | Customer | VAT on the lines |
|---|---|---|
| Not registered for VAT | Any | 0%, category `O` (outside the scope of VAT) |
| Registered for VAT | Romania | The company's default VAT rate |
| Registered for VAT | EU company with a VAT number on the Stripe customer | 0%, category `AE` (reverse charge) |
| Registered for VAT, OSS enabled | EU customer without a VAT number | The destination country's rate |
| Registered for VAT | Outside the EU | 0%, category `Z` |

The customer's country comes from the billing address on the Stripe customer, then the shipping address, then the prefix of the VAT number. A customer already in Storno.ro keeps the country saved on the client.

In auto mode:

- Only invoices for Romanian customers go to ANAF. An invoice for a customer in another country is issued and stays in Storno.ro with the status issued. It is not sent to SPV and no error is raised.
- If Stripe gives no country for a new customer, the invoice stays a draft so you can set the country and check the VAT before it gets a number.

### Storno Reversal Flow

When a Stripe refund exists for a payment that has a linked Storno.ro invoice, the app can issue a **storno invoice** (factura de storno) — a reversal of the original invoice rather than a separate credit-note document:

1. Issue the refund in your Stripe dashboard, then open the payment's detail page
2. In the app's **Refunds** section, each refund shows its linked storno invoice (if any)
3. If none exists, click **Create storno invoice** — the app resolves the refund → charge → Stripe invoice → parent Storno.ro invoice chain and reverses the original invoice
4. The storno keeps the original invoice's series, document type, and per-line VAT rates, with **negated quantities**. A full refund reverses the whole invoice; a partial refund reverses proportionally
5. The storno is then submitted to the e-invoice provider following the same status pipeline as regular invoices

If the original payment has no parent e-invoice in Storno.ro, the app explains that the e-invoice must be created first.

### Status Pipeline

Invoices and storno reversals progress through these statuses:

```
Draft → Issued → Sent to provider → Validated
                                 → Rejected (retry available)
```

The app shows the current status with color-coded badges and provides retry functionality for rejected invoices.

## Authentication

The app uses the OAuth 2.0 Device Authorization Grant ([RFC 8628](https://datatracker.ietf.org/doc/html/rfc8628)):

1. The app calls `POST /api/v1/stripe-app/oauth/device` to receive a `device_code` (long, opaque, polled by the app) and a `user_code` (short, shown to the user)
2. The app displays a link to `https://app.storno.ro/stripe-link?code={user_code}` that the user clicks to open the consent page
3. The user signs in to Storno.ro, selects which company to authorize, and approves the request via `POST /api/v1/stripe-app/oauth/approve` (body: `user_code`, `company_id`, `approve: true`). The server verifies that the user has access to the requested company before recording the grant.
4. The app polls `POST /api/v1/stripe-app/token` with `grant_type=device_code` until it receives access and refresh tokens
5. Tokens are stored in Stripe's encrypted secret store (scoped per user)
6. Tokens auto-refresh on expiration
7. On 401 responses, the app automatically clears tokens and prompts re-authentication

### Stripe Permissions

The app requires these Stripe permissions:

| Permission | Purpose |
|------------|---------|
| `customer_read` | Match Stripe customers with Storno.ro clients |
| `payment_intent_read` | Display payment statuses and link payments to e-invoices |
| `charge_read` | Read charge refunds to create storno reversals |
| `invoice_read` | Create e-invoices from Stripe invoices |
| `subscription_read` | View subscription billing cycles |
| `secret_write` | Securely store authentication tokens |

## Disconnecting

To disconnect your Storno.ro account, go to the app settings and click **Disconnect**. You will be asked to confirm before the action is taken. This revokes the authentication tokens and clears all stored credentials from Stripe's secret store.
