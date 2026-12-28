---
title: Changelog
description: API version history and breaking changes.
---

# Changelog

All notable changes to the Storno.ro API are documented here.

## 2026-12-28: Stripe app, invoice series by metadata

### Added

- **Stripe app, series.** The app settings can map a Stripe metadata value to an invoice series, so one Stripe account that sells several products keeps a series for each. The value is read from the invoice line, then the subscription, then the invoice. See [Invoice series](/integrations/stripe-app#invoice-series). The settings screen arrives with the next version of the app.

### Fixed

- **Stripe app, confirmation text.** With Auto mode off, "Create e-invoice" and the storno for a refund create a draft and send nothing. The confirmation said the document would be sent to ANAF in both modes. It now follows Auto mode.

The API is unchanged.

## 2026-12-27: Stripe app, totals equal to the Stripe invoice

### Changed

- **Stripe app.** An invoice created from Stripe now has the total of the Stripe invoice. Line amounts are taken with discounts and Stripe taxes in them, as prices that include VAT, and the VAT is worked out inside that amount. Before, the company's VAT was added on top of the Stripe amount and discounts were left out. See [Amounts](/integrations/stripe-app#amounts).

### Fixed

- **Stripe app, payments.** A payment from `invoice.paid` is recorded with the date of the Stripe payment, and no longer leaves the invoice partly paid because of the VAT added on top.
- **Stripe app, Auto mode.** When creating, issuing or sending an invoice fails for a temporary reason, the webhook answers with an error and Stripe delivers the event again. The second delivery continues from where the first one stopped and never creates a second invoice.

The API is unchanged.

## 2026-12-27: Stripe app, line prices in Auto mode

### Fixed

- **Stripe app, Auto mode.** An invoice created from a Stripe `invoice.finalized` event took the total of each line as its unit price, so a line with a quantity above 1 was multiplied by the quantity twice. The unit price is now read from the line, or worked out from the line total and the quantity. Invoices created with "Create e-invoice" in the app were not affected.

The API is unchanged.

## 2026-12-27: fiscal code of clients not registered for VAT, on import

### Fixed

- **Fiscal code and trade register number were swapped.** For a party with no `PartyTaxScheme` (not registered for VAT), an imported e-Factura XML gave the client the trade register number as fiscal code and the fiscal code as registration number, when the issuer wrote the register number in `PartyIdentification/ID` and the fiscal code in `PartyLegalEntity/CompanyID`. The import now takes as fiscal code the value written like one, and as registration number the value written like a trade register number. A client whose `PartyLegalEntity/CompanyID` only repeats the fiscal code no longer gets it as registration number.

The API is unchanged.

## 2026-12-27: background workers wait before a restart

### Fixed

- **Self-hosted: 100% CPU with nobody using the app.** From 2.7.53 to 2.7.99 a background worker that could not start, for instance while Redis was unreachable, was started again at once, hundreds of times a minute. On a small server this took all the CPU and the app answered 504. A worker that fails now waits 15 seconds before the next start. Upgrade to 2.7.100. See [self-hosting](/getting-started/self-hosting#troubleshooting).

The API is unchanged.

## 2026-12-25: routes per user and per IP in API usage

### Added

- **Routes for every caller.** The API usage page opens the route list for a signed-in user or an anonymous IP address too, not only for an API key or an OAuth client. `GET /api/v1/admin/api-usage/actors/{type}/{id}` and the MCP tool `admin_api_usage_actor`. See [API usage](/api-reference/admin/api-usage#get-caller-usage).
- Routes of users and IP addresses are counted from this release on. Their totals for earlier hours stay, without the split per route.

## 2026-12-24: API usage for the instance admin

### Added

- **API usage in the admin area.** A super admin sees which routes are called, through which channel (web, mobile, API key, OAuth app, anonymous), by which caller, and which callers hit the rate limit, fail authentication, mostly get errors or send 3,000 requests in an hour. `GET /api/v1/admin/api-usage`, `GET /api/v1/admin/api-usage/actors` and `GET /api/v1/admin/api-usage/credentials/{id}`, with the MCP tools `admin_api_usage`, `admin_api_usage_actors` and `admin_api_usage_credential`. Counters are kept per UTC hour for 90 days and start with this release. See [API usage](/api-reference/admin/api-usage).
- **Self-hosted.** The counting costs two small writes per request, after the response is sent. `API_USAGE_TRACKING=0` turns it off.

## 2026-12-21: Settings reorganized in the apps

### Changed

- **One Settings area in the web app.** The sidebar groups Settings, Data and Integrations became a single Settings entry with seven groups: My account, Organization, Company, Documents, Connections, Developers and Data. `/settings` is an overview of all pages. The page addresses did not change, so existing links keep working.
- **Security has its own page.** Password, passkeys, two-factor authentication and account deletion moved from the profile to `/settings/security`.
- **Imported collections in one page.** Courier statements, bank statements and marketplace reports are tabs of `/settings/collections`. The old addresses redirect to the matching tab.
- **Mobile app.** Bank accounts, document series, VAT rates, email templates, API keys, OAuth2 apps, team, organization and remote signing moved from the Menu into Settings, grouped the same way. The Menu search still finds them.

The API is unchanged.

## 2026-12-18: remote signing

### Added

- **Signing from the phone or another computer.** With the token plugged into the computer where the Storno agent runs (1.11.0+), PDF documents can be signed from the mobile and web apps. The PIN is sealed on the device for the agent's key, a request lives 3 minutes, and two wrong PINs in a row lock the feature at the computer. Paid plans. See [remote signing](/api-reference/remote-signing/overview).
- **State of remote signing over the API.** `GET /api/v1/remote-signing/agents`, `GET /api/v1/remote-signing/requests` and `GET /api/v1/remote-signing/requests/{id}`, with the MCP tools `remote_signing_agents`, `remote_signing_requests` and `remote_signing_request_get`. Read-only for API keys and OAuth tokens, scope `settings.view`.

## 2026-12-17: invoice exchange rate and VAT mentions

### Added

- **Exchange rates for a date.** `GET /api/v1/exchange-rates?date=YYYY-MM-DD` and the MCP tool `exchange_rates_list` return the rates an invoice with that tax date uses. See [exchange rates](/api-reference/exchange-rates/rates).
- **VAT mentions on the PDF.** Invoices and proformas with reverse charge print "Taxare inversă", in the language of the document. Exempt, margin scheme, intra-Community, export and not-subject lines print their mention too. See [invoice PDF](/api-reference/invoices/pdf).

### Changed

- **The exchange rate is fixed at issue.** `exchangeRate` is no longer left null when a foreign-currency invoice is issued without one: it gets the last BNR rate published before the tax date. A rate you send still wins. On update, `null` clears the rate, and a change of currency or tax date drops it. See [issue](/api-reference/invoices/issue#exchange-rate).
- **Older invoices without a rate.** Their PDF and XML use the rate of the invoice date instead of the rate of the day they are generated.
- **Declarations convert every foreign currency invoice.** D300, D301, D394 and D406 counted an invoice without `exchangeRate` 1 to 1; they now use the rate of its tax date. D390, D392 and D393 added up amounts in the invoice currency; they are now in lei. When no rate is available, creating or recalculating the declaration answers 400 and the D301 warning `MISSING_EXCHANGE_RATE` is gone. See [exchange rates](/api-reference/declarations/create#exchange-rates).
- **Received invoices keep the supplier's rate.** When the e-Factura XML gives the VAT in lei too, the sync stores the rate it implies in `exchangeRate`.

## 2026-12-12: sign-ups reach Meta only with cookie consent

### Changed

- **Meta Conversions API needs consent.** `POST /api/auth/register` and `POST /api/auth/google` report a new account to Meta only when `attribution.consent` is `true` or the request carries the `cookie_consent=accepted` cookie that the banner on storno.ro and app.storno.ro sets for the whole domain. Without consent `fbc` and `fbp` are dropped and no event is sent. Sign-ups from the mobile app, which sends no consent, are not reported. See [environment variables](/getting-started/environment-variables).

## 2026-12-12: declarations filed through the Agent queue, supplier prices

### Added

- **Filing queue for the Storno Agent.** `POST /api/v1/declarations/{uuid}/submit`, `bulk-submit` and the MCP tool `declarations_submit` (remote MCP included) put the declaration in the new status `queued`. ANAF takes declarations only with the taxpayer's qualified certificate, so the Storno Agent with SPV monitoring enabled files it on its next check, within about 15 minutes, through `GET /api/v1/declarations/agent-queue`. The submit answer carries `filing.agentListening`. See [submit](/api-reference/declarations/submit).
- **Automatic retries on ANAF server errors.** Eroare tehnica bd01, HTTP 5xx, 408, 429, timeouts and maintenance pages put the declaration back in `queued` after 15 min, 30 min, 1 h, 2 h, then every 4 h, 8 retries in all; `submitAttempts` and `nextAttemptAt` show where it stands. A refusal on the merits is not retried. A declaration in `error` can be submitted again.
- **Filing outcome notifications.** `declaration.accepted`, `declaration.rejected` and `declaration.retry_exhausted`, in-app, push and e-mail (on by default). See [notification preferences](/api-reference/notification-preferences/get).
- **Supplier price changes.** `GET /api/v1/suppliers/{uuid}/insights` returns `prices`: each item's first and last unit price over 12 months, how many items went up, down or stayed, and the average change weighted by spend. See [supplier insights](/api-reference/insights/supplier).

### Changed

- **A person's received invoices are paid.** Every incoming invoice of a company of type `individual` is settled for its total on its issue date (`amountPaid = total`, `paidAt` = issue date), on import, sync and edit. Existing ones were settled by the 2.7.72 migration.
- **Dashboard config for a person.** `PUT /api/v1/dashboard/config` drops company-only widgets for a company of type `individual` instead of answering 400, so the mobile app can save it. An id outside the catalog is still refused.

### Agent

- Filing from the queue needs Storno Agent 1.9.0 or later with SPV monitoring enabled for the company. Until it runs, queued declarations wait; they can still be filed from the web app with the agent open in the browser.

## 2026-12-10 — Admin: health, revenue and user security

### Added

- **Platform health.** `GET /api/v1/admin/health/summary`, `/health/anaf`, `/health/anaf/{companyId}`, `/health/queue` and `/health/failures` show broken ANAF tokens, stale syncs, rejected documents, the failed queue and failed webhooks, imports, backups and push sends across all customers. Read-only. See [Admin Health](/api-reference/admin/health).
- **User file and security actions.** `GET /api/v1/admin/users/{id}` returns memberships, sign-in methods, 2FA, devices, API tokens, logins and recent audit rows. New routes reset 2FA, revoke sessions, revoke one API token and send a password reset, all audit-logged. `GET /api/v1/admin/users/export` downloads the filtered list as CSV. See [Admin User Security](/api-reference/admin/user-security).
- **Organization changes.** `PATCH /api/v1/admin/organizations/{id}` accepts `plan`, `isActive` and `trialEndsAt` and answers with `warnings` (`stripe_managed`, `plan_not_effective`). The detail route adds usage, dunning, owner email and licence keys.
- **MCP.** New tools `admin_health_summary`, `admin_health_anaf`, `admin_health_anaf_company`, `admin_health_queue`, `admin_health_failures`, `admin_user_get`, `admin_organization_get`, `admin_organization_update`, `admin_user_reset_2fa`, `admin_user_revoke_sessions`, `admin_user_revoke_api_token`, `admin_user_send_password_reset`, `admin_revenue` and `admin_metrics`.

### Changed

- **Admin lists.** `GET /api/v1/admin/users` takes `active`, `verified`, `role`, `sort` and `order` and returns each user's `organizations`. `GET /api/v1/admin/organizations` takes `plan`, `status`, `active`, `trial`, `sort` and `order` and returns owner email, invoice usage, subscription and dunning fields. `GET /api/v1/admin/email-log` takes `organizationId`.
- **MRR.** `/revenue` and `/metrics` count only active subscriptions, with the yearly price divided by 12 and no discount. They add `trialing`, `trialPipelineMrr`, `pastDue`, `canceling`, `atRisk` and `mrrEstimatedCount`. See [Admin Revenue and Metrics](/api-reference/admin/revenue).
- **Impersonation.** Starting and stopping (`POST /api/v1/admin/impersonation/stop`) are audit-logged, and audit rows written during impersonation carry `changes._impersonatedBy`.

## 2026-12-09 — Avize: totaluri pe PDF, e-Transport până la UIT

### Fixed

- **e-Transport ends with the UIT.** ANAF gives the UIT in the upload answer and confirms it on the status call. A delivery note accepted by ANAF now reaches `etransportStatus = ok` with `etransportUit` filled; before, it stayed `uploaded` and ended as `pending_timeout`.
- **The reason ANAF gives for a refused upload** is stored in `etransportErrorMessage`.
- **Partner without a tax id.** For national transport the notification declares the client's CUI, the CNP of a person, or `PF`.
- **Delivery note PDF.** The PDF ends with subtotal, VAT and total. `hidePrices=true` now leaves prices and totals off; before, it hid nothing. `hideVat=true` ends the totals with the subtotal. See [Delivery note PDF](/api-reference/delivery-notes/pdf).
- **Trial balance.** A month whose balance was deleted can be uploaded again. `POST /api/v1/balances/upload` used to answer `500`.

### Changed

- **`POST /api/v1/delivery-notes/{uuid}/submit-etransport` checks before queueing.** The business rules, the XML schema, Schematron and the ANAF token are checked during the call. A delivery note that fails is not queued: the answer is still `200` with the delivery note, with `etransportStatus` set to `validation_failed` or `upload_failed` and the reasons in `etransportErrorMessage`. Read `etransportStatus` from the answer. See [Submit to e-Transport](/api-reference/delivery-notes/submit-etransport).
- **Weights must be above zero.** A line with net or gross weight 0 is refused by the e-Transport rules with a readable message, as ANAF's schema requires.
- **Web and mobile app.** Creating a client with a CUI that already exists says that the existing client was kept.

## 2026-12-01 — Luna față de normal, pe furnizori și clienți

### Added

- **Month against normal.** `GET /api/v1/reports/vs-normal?type=supplier|client&month=YYYY-MM` compares each partner's net in a month with its normal month, which is the average of the months with invoices over the 12 months before. A month without invoices does not lower the average, so a partner billed once a quarter is compared with its usual invoice. The answer has the month total, up to 30 partners with their difference and percent change, the new partners, and up to 5 regular partners with nothing in that month. It needs `report.view` and a plan with reports (`402` with code `PLAN_LIMIT` otherwise); a bad type answers `422` with code `INVALID_TYPE`, a bad month `422` with code `INVALID_MONTH`. See [Month against normal](/api-reference/insights/vs-normal).
- **MCP.** New tool `reports_vs_normal`.
- **Dashboard top clients.** `GET /api/v1/dashboard/top-clients-revenue` and `GET /api/v1/dashboard/top-outstanding-clients` return `totalAmount`, the whole figure the listed clients are part of, so a share can be shown for each row.

## 2026-11-29 — Rezumate pe client, furnizor, factură și cheltuieli lunare

### Added

- **Client insights.** `GET /api/v1/clients/{uuid}/insights` returns how a client pays (average days late, null below 5 fully paid invoices), its net sales and share of the company's sales over the last 12 months, the monthly series and the top items. See [Client insights](/api-reference/insights/client).
- **Supplier insights.** `GET /api/v1/suppliers/{uuid}/insights` returns purchases and their share, this month against last month, the open invoices to pay, the top items, the item whose unit price rose the most, and the months a recurring service was missing or billed twice. See [Supplier insights](/api-reference/insights/supplier).
- **Invoice insights.** `GET /api/v1/invoices/{uuid}/insights` compares an invoice with the partner's usual one (the median of earlier invoices, needs 5). An issued invoice also gets the expected payment date and the client's open balance. A received invoice also gets its lines, the unit price changes against the previous month and the other invoices due in the same week. See [Invoice insights](/api-reference/insights/invoice).
- **Expenses report.** `GET /api/v1/reports/expenses?month=YYYY-MM` returns the month's purchases against the previous month and the same month last year, the largest suppliers and items, and the increases worth a look. It needs `report.view` and a plan with reports (`402` with code `PLAN_LIMIT` otherwise); a bad month answers `422` with code `INVALID_MONTH`. See [Expenses report](/api-reference/insights/expenses).
- **Item grouping.** Line descriptions that differ only by a date, a period or HTML leftovers count as one item, per supplier for received lines and per company for issued lines. The period is kept as data. See [how items are grouped](/api-reference/insights/overview#how-items-are-grouped).
- **MCP.** New tools `clients_insights`, `suppliers_insights`, `invoices_insights` and `reports_expenses`.

## 2026-11-28 — Căutare după client, CUI și nume, căutare globală

### Added

- **Global search.** `GET /api/v1/search?q=` looks through invoices, proforma invoices, clients, suppliers and products of a company in one request and returns the first matches of each kind with a title, a subtitle, the status, the date and the page of the record. `types` narrows the kinds and `limit` sets the results per kind (default 5, at most 20). A kind the caller may not read is left out. See [Global search](/api-reference/search/overview).
- **Web app: records in Cmd+K.** The palette shows matching invoices, proformas, clients, suppliers and products as you type and opens the record on select.
- **MCP.** New tool `search`.

### Changed

- **The `search` parameter of every list matches word by word.** The text is split into words and a row matches when every word appears in one of the searched columns, so the order does not matter and a name can be combined with a tax id (`exemplu 12345678`). A tax id typed as `RO12345678` or `RO 12345678` is searched as its digits. Spaces around the text are ignored. See [how text is matched](/api-reference/search/overview#how-text-is-matched).
- **More columns are searched.** Invoices, proforma invoices, delivery notes, receipts and recurring invoices also look at the linked client's CUI, CNP and VAT code. Clients also match by registration number, client code and contact person, suppliers by email and registration number.

### Fixed

- **Web app: searching the invoice list looked only at the current month.** The list opens on the current month and the search kept that period, so an invoice of the same client from another month did not appear. Typing a search now looks at every period, and clearing it brings the month back. A period you picked yourself stays.
- **`%` and `_` in a search matched any text.** `search=%` returned every record. Both characters now match as typed.

## 2026-11-22 — Reamintiri pentru restanțele mai vechi

### Added

- **Reminder backlog.** `POST /api/v1/companies/{uuid}/overdue-reminders/backlog` counts (`"dryRun": true`) or emails the overdue invoices that passed a reminder step before the daily run could send it, for example because the reminders were off at the time. Each client gets one email listing all of their backlog invoices, and the invoices are marked so a second call sends nothing for them. Nothing is sent unless the call is made. See [Send the reminder backlog](/api-reference/companies/overdue-reminders-backlog).
- **MCP.** New tool `companies_overdue_reminders_backlog`, a dry run by default.

## 2026-11-20 — Reamintiri automate de plată, import de încasări și XML e-Factura

### Added

- **Automatic overdue reminders.** A company can have its clients emailed about overdue invoices. `PATCH /api/v1/companies/{uuid}` takes `overdueRemindersEnabled` and `overdueReminderSteps` (1 to 5 steps of `{ days, subject, body }`, default 3, 7 and 14 days after the due date), and company responses return both. Each step is one email per invoice, sent to the client with the invoice PDF every day at 09:30 UTC, on the step's day or up to 2 days late. Older steps are never sent, so turning the reminders on or importing history does not email clients about invoices that are long overdue. Reminders stop when the invoice is fully paid, count toward the plan's daily document email limit and appear in `GET /api/v1/invoices/{uuid}/emails` with category `payment_reminder`. See [Overdue reminders](/concepts/overdue-reminders).
- **Opt-outs for reminders.** Clients take `overdueRemindersDisabled` on create and update. `POST /api/v1/invoices/{uuid}/overdue-reminders` with `{ "enabled": false }` excludes one invoice, also an issued one. Invoice detail returns `overdueRemindersDisabled`, `lastOverdueReminderDays` and `lastOverdueReminderAt`. See [Overdue reminders for an invoice](/api-reference/invoices/overdue-reminders).
- **`[[days_overdue]]` in email templates.** The variable gives the whole days past the due date, in reminder steps and in the invoice emails you send yourself.
- **Collections import.** `importType: "payments"` reads the collections of issued invoices, one row per payment (`invoiceNumber`, `amount`, `series`, `paymentDate`, `paymentMethod`, `reference`, `notes`), for every source that imports invoices. Several rows for one invoice are its partial payments. The first imported payment replaces the placeholder payment of an invoice imported as history, and re-importing the same file adds nothing. `revert` removes the job's payments and restores the placeholders. See [Imports](/api-reference/import/overview).
- **e-Factura XML import.** The new source `efactura` reads UBL `Invoice` and `CreditNote` files, one `.xml` or a `.zip` of up to 5000, as `invoices_issued` or `invoices_received`. The invoices are history: status `synced`, never sent to ANAF. A credit note becomes a negative invoice linked to the invoice it names. An invoice of another company is refused.
- **Import filters.** `importOptions` on `POST /api/v1/import/{id}/execute` takes `dateFrom`, `dateTo` and `clientCifs` for invoice imports. Rows outside the filter count as skipped. Invalid values answer `422`.
- **`stornoOf` on invoice imports.** The new target field holds the number of the invoice a storno reverses. The storno is linked to that invoice and gets status `refund`. The reversed invoice becomes `refunded` when it is an imported record itself.
- **MCP.** New tool `invoices_overdue_reminders`. `companies_update` takes `overdueRemindersEnabled` and `overdueReminderSteps`; `clients_create` and `clients_update` take `overdueRemindersDisabled`. `import_upload` and `import_template` take `payments`, `import_upload` takes the source `efactura`, and `import_execute` documents the filter options.

- **Realtime events for every document change.** The company channel `invoices:company_{uuid}` now also carries `invoice.changed` (an invoice, one of its payments or one of its emails changed), `proforma.changed`, `receipt.changed`, `delivery_note.changed`, `recurring_invoice.changed` and `client.changed`, whoever made the change: another user, another session, a background job. The events carry only `type`; a client refetches what it shows.

### Fixed

- **Web app: realtime stopped in a tab left open for more than an hour.** The realtime token and the session expire together, and the token renewal failed quietly once the session had expired. The renewal now refreshes the session first. A page that leaves a channel no longer cuts off the other listeners of that channel, and a tab that was in the background or lost its connection refetches when it comes back.
- **Mobile app: an open invoice did not refresh on realtime events.** Events now refresh the open document, its payments and its events, each kind of event refreshes its own lists, and everything is refetched when the app returns from the background. Leaving the sync screen no longer stops the realtime updates of the other screens.

### Changed

- **Facturis sales journal.** The `facturis` source also reads the columns added to the journal by their usual names: due date, amount left to pay, paid amount, state and `stornoOf`. The collection status and the due date of its invoices now come in with the import.

## 2026-11-18 — Token ANAF legat de firmă, chei de idempotență pe firmă

### Added

- **Exclusive ANAF token links.** `POST /api/v1/anaf/token-links` takes `exclusive: true` with a `companyId`: the token the link produces is bound to that company, used for it alone and never for another company, and deleting it revokes that one company. The default stays as it was: tokens are shared by the companies of the organization, so one certificate with rights on all of them needs no per-company setup. See [ANAF Token Links](/api-reference/anaf/token-links).
- **Link result.** `GET /api/v1/anaf/token-links/{linkToken}/result` tells the user who created a link whether it was authorized and which `tokenId` it produced. `POST /anaf/token-links` and the list now also return `companyId` and `exclusive`; tokens carry `exclusive`.
- **Active link limit per organization.** The limit of 5 active links per user can be raised for an organization that enrols many companies at once. The 429 response carries `code: TOO_MANY_ACTIVE_LINKS` and the `limit`.

### Fixed

- **Idempotency keys are scoped to the company.** A key was looked up across all companies: the same `idempotencyKey` sent for another company returned the first company's invoice (or receipt) and created nothing. Shop plugins build the key from the order number, so two shops with the same order number collided. The key is now unique per company, for invoices and receipts.
- **`vatRateId` on document lines was ignored.** Invoices, proformas, recurring invoices, receipts and delivery notes read only `vatRate`, so a line sent with `vatRateId` alone got the 21% default without any error. `vatRateId` now sets the percentage and category of the line from the company's rate, `vatRate` still wins when both are sent, and an id that is not a rate of the company is refused. The create pages state the default: with neither field a line gets 21%, also for a company that is not a VAT payer, which must send `vatRate: "0.00"`. The MCP tools (`invoices_create`, `proforma_invoices_create`, `recurring_invoices_create`, `receipts_create`, `delivery_notes_create` and their updates) gained `vatRate` and `vatCategoryCode`; they only had `vatRateId`.
- **`collect` on a retried create.** Retrying `POST /invoices` with the same key and a partial `collect` recorded the payment again. `collect` now applies only while the invoice has no payment.
- **API reference checked against the code.** About 250 pages were corrected where they described fields, routes, status codes or limits the API does not have. The changes that matter most to an existing integration: list responses are wrapped in `data` (declarations in `items`) and carry no `pages`; identifiers are `id`, not `uuid`; errors are `{"error": "..."}` with an optional string `code`, 400 for most validation failures and 422 for a wrong document state; `limit` defaults to 10 and is capped at 20; webhooks are signed in `X-Webhook-Signature` (bare hex HMAC-SHA256) and the event list is the one `GET /api/v1/webhooks/events` returns; recording a payment updates `amountPaid`, `balance` and `paidAt`, not the invoice `status`; `efacturaDelayHours` accepts null, 2, 24, 48, 72 or 96; the refresh route is `/api/auth/refresh`; email template placeholders are `[[name]]`; there is no general per-request rate limit today, only the per-endpoint and ANAF limits.
- **Token link documentation.** The create response field is `linkUrl` (not `url`) and the public status returns `expired`, `used`, `completed` and `expiresAt` (not `status` / `tokenId`). The token list and delete pages now show the real response shapes.

## 2026-11-15 — Centrifugo 6

### Changed

- **Self-hosted deployments run Centrifugo 6.** `docker-compose.yml`, `centrifugo.json` and the Helm chart moved from version 5 to version 6. The API, the tokens, the channels and the client libraries are unchanged; only the server's configuration layout differs. Take the new `docker-compose.yml` and `centrifugo.json` together, see [Self-Hosting](/getting-started/self-hosting#centrifugo-5-to-6). The `.env` variables and the chart values keep their names.
- **Helm chart: channels need a subscription token.** The chart's realtime configuration let any connected client subscribe to a channel by name; it now matches the Docker Compose configuration, where only a token issued by `POST /centrifugo/subscription-token` grants a channel.

## 2026-11-15 — Istoricul de facturi din orice program

### Added

- **Invoice history import for every program.** `invoices_issued` and `invoices_received` were offered only by a few sources with a fixed layout; they are now available for every source that imports clients (SmartBill, SAGA, Oblio, FGO, FacturisOnline, EasyBill, Ciel, Factureaza, FacturarePro, IceFact) and for any CSV / XLSX spreadsheet (`generic`). The preview suggests the mapping from the usual names of the report's columns and reads both one row per invoice and one row per invoice line. The collection status comes from the file (`Rest de plată`, `Încasat`, `Stare`) and gives paid or partially paid invoices with their payment; missing clients are created from the invoice. In the web app: *Setări → Import / Export → Import*, type *Facturi emise* or *Facturi primite*. See [Imports](/api-reference/import/overview).

- **Invoice and client XML exports.** The invoice XML that invoicing programs export for the accountant (`<Facturi><Factura><Antet>` / `<Linie>`) is read by `invoices_issued` and `invoices_received` for `smartbill`, `saga`, `oblio`, `fgo` and `generic`: one invoice per `<Factura>`, one line per `<Linie>`, the mapping fully suggested. An invoice that belongs to another fiscal code than the company's is refused. The client XML (`<clienti><linie>`) is recognised by the client import whatever the spelling of its fields.

### Fixed

- **Client import did not store the bank and the IBAN**, although both could be mapped.
- **Clients with an `RO` prefix were duplicated on a second import**: the file's `RO12345678` was not recognised as the stored `12345678`.
- **Multi-row invoices lost lines at the batch boundary.** In a file with one row per invoice line, every 100th invoice kept only its first line. Batches are now written when the next invoice starts.
- **Line value and collection of multi-row invoices.** The net value of a line mapped from a column was not stored on the line, and `markAsPaid` created the payment for the first line instead of the invoice total.
- **Clients were not recognised across the `RO` prefix.** An invoice carrying `RO12345678` now links to the client stored as `12345678`, and the other way round. The Facturis sales journal creates the clients it does not find, as its guide says.
- **Received invoices with the same number from different suppliers** are no longer skipped as duplicates of each other.

### Changed

- **Import wizard.** Import types the selected source cannot read stay visible, disabled, with the reason, instead of disappearing from the list.
- **Billing page.** When the plan list cannot be loaded the page says so and offers a retry, instead of stating that no plans are configured.

## 2026-11-09 — Import de furnizori

### Added

- **Supplier import.** `POST /api/v1/import/upload` accepts `importType: "suppliers"`: the supplier list exported by another invoicing or accounting program (every source that imports clients — SmartBill, SAGA, Oblio, FGO, FacturisOnline, EasyBill, Ciel, Factureaza, FacturarePro, IceFact) or any CSV / XLSX spreadsheet (`generic`). The preview suggests the mapping from the program's own column names and from the usual names of renamed columns (`Denumire furnizor`, `CIF`, `Cod fiscal`, `Localitate`, `Cont bancar`…). A supplier the company already has (same fiscal code, or same name when the row has none) is not duplicated and not overwritten — only its missing fields are filled in and the row counts as updated; `revert` deletes the suppliers the job created. In the web app: *Setări → Import / Export → Import*, type *Furnizori*. `GET /api/v1/import/template?importType=suppliers` returns the model file. MCP: `import_upload` and `import_template` take `suppliers`. See [Imports](/api-reference/import/overview).

## 2026-11-06 — Declarat nu înseamnă plătit

### Added

- **Payment reminders for filed returns.** The fiscal-deadline digest stops the moment a return is filed, which left the payment itself unwatched. `app:notifications:payment-due` (daily) now sends every user of the company a `declaration.payment_due` notification the day before and on the day the tax of a filed D100, D112, D300, D301 or D398 falls due (the 25th of the month after the period, the end of the following month for D398, moved to the next working day), naming the return, the period, the day it was filed and — when Storno computed the return — the amount. VAT returns are reminded only when they show VAT to pay. In-app, push and e-mail (on by default), configurable under notification preferences in the web and mobile apps.
- **Fișa rol watched automatically.** `POST /api/v1/spv/sync-prepare` takes `includeRequests: true` and answers with `requests[]`: the periodic reports due now — the fișa rol (taxpayer account statement), at most once every 28 days per company — each recorded as a pending SPV request with the `anafUrl` to place through the certificate. The storno-agent's unattended monitor places them on every sync. When the statement lands in the inbox the backend reads its closing totals (obligations unpaid, interest and penalties computed and not yet charged, per tax), writes them into the document's summary and, when anything is unpaid, notifies the users with `spv.unpaid_balance` (amount, accessories, breakdown by tax). MCP: `spv_sync_prepare` takes `includeRequests`. See [Sync the SPV inbox](/api-reference/spv/sync).

### Changed

- **D100 for a quarterly profit-tax payer must close a quarter.** `POST /api/v1/declarations` rejects a D100 for a month other than 03, 06, 09 or 12 when the company declares its profit tax quarterly: filed for another month, the return declares the tax on a period that was already declared, ANAF books it as an extra debt with a due date months in the past and re-allocates the payments made since — the usual road to a somație. A monthly D100 for obligations that are monthly by nature (dividend tax, withholding) is still accepted with `periodType: "monthly"`.

## 2026-10-29 — Unitățile de măsură în limba documentului

### Fixed

- **Units of measure on PDFs and in the apps.** Lines carry either the Romanian labels the apps save (`buc`, `ora`, `luna`) or the UN/ECE codes e-Factura invoices come with (`H87`, `C62`, `HUR`, `MON`), and both were printed as stored — so an English invoice said *buc* and a received invoice said *C62*. Every PDF (invoice, proforma, delivery note, fiscal receipt) now prints the unit in the document's language (ro / en / de / fr: *buc* → *pcs* / *Stk.* / *pcs*, *H87* → *buc*), and the web document views show it in the interface language. Unknown values stay as they are.

## 2026-10-28 — Chitanță pentru încasările în numerar

### Added

- **Chitanță for a cash payment.** `POST /api/v1/invoices/{uuid}/payments/{paymentId}/receipt` issues the chitanță for a cash payment already recorded on an issued invoice — a number from the receipt series (default or `seriesId`), a date (default the payment date) — without recording a second payment; `GET …/receipt/pdf` downloads it (A5, amount in words). The payment carries `receiptNumber`, `receiptDate`, `receiptSeriesId`, `receiptIssuedAt`; the invoice timeline gets `receipt_issued`. In the web app and the mobile app the payment history offers *Emite chitanța* on cash payments and the PDF afterwards. MCP tools: `payments_receipt_issue`, `payments_receipt_pdf`. See [Cash receipt](/api-reference/payments/receipt).

### Fixed

- **Cash register direction.** A cash payment recorded on an *issued* invoice was counted as cash **out**; it is now cash **in** (labelled with the chitanță number when one was issued), and only cash payments on *received* invoices count as cash out. The balance and the ledger changed accordingly.

## 2026-10-23 — Adnotări MCP pe toate tool-urile

### Changed

- **storno-cli 1.0.55 — MCP tool annotations.** Every one of the 372 tools now carries explicit `title`, `readOnlyHint`, `destructiveHint`, `idempotentHint` and `openWorldHint` annotations (never left unset), so Claude, ChatGPT and other MCP clients can tell a read from a write and a write from a delete before calling anything: 178 read-only tools, 44 destructive ones (deletes, cancellations, revocations, `import_revert`, `backup_restore`), 42 that reach outside Storno (ANAF, VIES, BNR, mail, the Storno Agent, webhooks). The hosted server at `mcp.storno.ro` runs this version.

## 2026-10-22 — TVA OSS pe trimestru în raportul de TVA

### Added

- **Profit tax estimated from invoices.** `GET /api/v1/balances/analysis` carries a `profitTaxEstimate` section computed from the invoices alone (so it shows before any trial balance is uploaded): per quarter and year to date, revenue from issued invoices and expenses from received invoices in lei (invoice rate, else BNR monthly average), gross profit, 16 % profit tax and the 1 % / 3 % micro tax for comparison. Information only — non-invoiced costs are missing. It comes with `tips`: the zero-cost sponsorship headroom (the lesser of 0.75 % of turnover and 20 % of the tax), the reinvested-profit lever before the running quarter closes (how much equipment put into service would cover the estimated tax), a warning when received invoices cover too little of the revenue, the dividends left after both taxes, and reminders on tax-free employee benefits, the R&D deduction and advance payments. Shown on `/reports/balances` in the web app and on the balance analysis screen of the mobile app. The monthly summary (email, and now also the in-app / Telegram / push `report.monthly_summary` notification) quotes the estimate and the sponsorship headroom, and `app:notifications:quarter-planning` reminds users 21 and 7 days before a quarter closes. See [Balance Analysis](/api-reference/reports/balance-analysis).
- **VAT report filters.** `GET /api/v1/reports/vat` takes a quarter (`year`+`quarter`), the whole year (`year`+`period=year`) or any date range (`from`+`to`) besides the month, and filters by `direction`, `clientId`, `supplierId`, `currency`, `vatRate` (only the lines at that rate count), `documentType` and `finalOnly` (drafts, rejected and converted documents out). The response carries `from`, `to`, the `filters` applied and the `currencies` present. The web page `/reports/vat` exposes them all; the mobile VAT screen gets period mode (month / quarter / year), direction and the final-documents switch; the MCP tool `reports_vat` takes the same parameters.

- **Quarterly OSS VAT.** `GET /api/v1/reports/vat/oss?year&quarter` shows the VAT charged to consumers in other EU member states, by state of consumption, VAT rate and invoice currency, converted to euro at the ECB reference rate of the last day of the quarter (the rule of the special VAT return, D398), with the payment due date, the unique reference `RO/<VAT code>/Q<n>.<year>` and the ANAF OSS account. Euro amounts are `null` while the quarter is still running. Shown under the monthly summary on `/reports/vat` in the web app and on the VAT report screen of the mobile app. MCP tool: `reports_vat_oss`. See [VAT Report](/api-reference/reports/vat-report).

- **D398 prepared automatically after each quarter.** On the day after a quarter closes, companies with the OSS scheme switched on get the special VAT return (D398) created as a **draft** from their invoices (`app:declarations:oss-draft`, daily; nothing is filed). Every user of the company receives the `declaration.draft_ready` notification (in-app, email by default, push) with the VAT due in euro, the payment reference and the filing deadline, so the return can be reviewed and filed by the accountant or from Storno. Preference under *Fiscal* in notification settings.

### Changed

- **D398 picks up untyped OSS sales.** The special VAT return is populated from invoices typed *special regime art. 314–315* as before, and now also from invoices without that type that plainly are OSS sales: VAT charged to a buyer who is not VAT registered in another EU member state. Such invoices are counted in `invoiceCounts.untyped` and flagged with the `UNTYPED_OSS_INCLUDED` warning. Invoices in a currency other than EUR or RON are converted with the ECB rate of that currency at the quarter end (the invoice's stored rate only when the ECB has none) instead of the stored rate alone, which treated an invoice without one as lei.

### Fixed

- **Invoice notes longer than 300 characters.** ANAF rejects a `cbc:Note` over 300 characters (`BR-RO-L300`). The invoice note (BT-22) and the line note (BT-127) are now split into several notes of at most 300 characters each in the e-Factura XML, so nothing is lost; the note stored on the invoice and printed on the PDF is untouched.
- **VAT report documentation** now describes the response the endpoint actually returns.

## 2026-10-14 — Storno Agent 1.8.2: reîncercări la erori de rețea, jurnal pe disc

### Changed

- **Storno Agent 1.8.2 — the SPV monitor retries network hiccups.** A sync that fails because ANAF reset or stalled the connection (`curl exited with code 56: Recv failure: Connection reset by peer`, a timeout, an empty reply, a dropped TLS handshake) or because a call to api.storno.ro did not go through is retried after 5, 15 and 45 seconds inside the same run before it counts as a failure and pushes the schedule back. PIN, token and HTTP errors are not retried.
- **Storno Agent 1.8.2 — log file.** Everything the agent prints is also appended, timestamped, to `~/.storno-agent/agent.log` (rotated at 5 MB, one older copy kept), so a failed unattended sync can be inspected even though the app runs without a terminal. The PIN is redacted as before.

## 2026-10-12 — Facturi recurente: sume calculate și sold descrescător

### Added

- **`[[suma:EXPR]]` in recurring templates.** Notes and line descriptions can print an amount computed at issue time from the BNR rate — `[[suma:1900*curs]]` is 1,900 EUR at the rate of the invoice date — with `curs`, `curs_EUR`, `curs_USD`…, `+ - * /` and parentheses. Amounts print in Romanian format.
- **Running balance.** A template may carry `balance` (RON) and `balanceStep` (an expression such as `1900*curs`): every issuance deducts the step, `[[sold]]` prints what is left, `[[sold_anterior]]` what there was and `[[rata]]` what was deducted (capped at the remainder); the template pauses when the balance reaches zero. Fields on `POST/PATCH /api/v1/recurring-invoices` and in the MCP tools.
- **`priceRule: expression`.** A template line can compute its unit price at issuance from the same names — `2000*curs - rata` is 2,000 EUR at the BNR rate minus this month's deduction — so a rent reduced by a balance settles exactly what is left in the last month.

## 2026-10-05 — Abonament în calendar

### Added

- **Calendar subscription.** `GET/POST/PATCH/DELETE /api/v1/calendar-feed` give each member a personal iCalendar link with the expiry items (vehicle documents, contracts, certificates) and the fiscal deadlines of the companies they can see, for Apple Calendar (`webcalUrl`), Google Calendar (`googleCalendarUrl`) and Outlook (`outlookUrl`). Events are all-day with alarms at 09:00; renewed items and filed declarations drop out at the next refresh. The body is served at `GET /api/v1/calendar/feed/{id}/{signature}.ics` without authentication; `regenerate: true` invalidates older links. MCP tools: `calendar_feed_get`, `calendar_feed_enable`, `calendar_feed_update`, `calendar_feed_disable`. See [Calendar subscription](/api-reference/calendar-feed/overview).

## 2026-09-23 — Termenele fiscale: un singur e-mail

### Changed

- **The fiscal deadline reminder is one digest a day per user, not one e-mail per company and declaration.** `fiscal.deadline` now goes out on a day that is 7, 3 or 1 days before an unfiled deadline of any of the user's companies and lists every deadline still due in the next 7 days, grouped by company, each declaration linking to its create dialog. The payload carries `data.companies[]` (`companyId`, `companyName`, `items[]`), `data.count` and `data.companyCount`; `data.companyId` is the first company listed.
- **Companies without activity are not reminded.** A deadline is listed only when the company issued or received an invoice in the period it covers; the declaration owed for employees (D112) and the deadlines carried by a case file always count. A dormant company still owes its (nil) declarations, but no longer fills the inbox with them.

## 2026-09-17 — Declarația unică: campania 2026

### Changed

- **The Declarația unică of the 2026 campaign is built the way ANAF's web application builds it**: the taxpayer's name is split into `nume_c`, `initiala_c` and `prenume_c`, the two chapter flags `bifa19` and `bifa23` are written and `bifa_succesor` is gone. ANAF's back office refuses a file that still carries the previous shape (`atributul trebuie sa exista`), while the validator ANAF publishes for download still expects it, so for that campaign Storno validates the declaration on its own rules and says so in the declaration's metadata.
- **The filing PDF of a web-application form comes from ANAF.** `GET /declarations/{uuid}/pdf` and the agent filing flow ask ANAF's own form to render the PDF from the XML, then sign and upload it as usual, so a campaign whose downloadable validator lags behind can still be filed from Storno.
- **A recipisa that lists errors marks the filing rejected.** The portal answers "Documentul este valid" as soon as it can read the file; whether the declaration entered ANAF's records is written in the recipisa, and that is what Storno now records (with the failed rule in the error message).

## 2026-09-17 — Chirie în valută: conversia în lei

### Added

- **Exchange rates are read from BNR's new address.** BNR moved its rate files to `curs.bnr.ro` and now answers the old `www.bnr.ro` paths with its home page, so Storno had been serving the last rates it managed to fetch. The daily feed and the new yearly one both use the new host.
- **Rent in a foreign currency is converted automatically** in the Declarația unică prefill (`GET /dosare/{id}/d212-prefill` and `dosare_d212_prefill`): the gross annual income is the contractual rent evaluated at the average annual exchange rate of the income year, the rate the National Bank of Romania publishes for that year, which is how this income is assessed when the tenant is a natural person. Storno computes it from BNR's own file for that year, as the mean of the twelve monthly means, which reproduces the published figure. The note on each contract states the rate used and whether it is the published figure or a mean computed from the daily series; a rent paid by a company is flagged, because there the tax is withheld at source. Previously such contracts came back with a gross income of 0 and a note to fill it in by hand.

## 2026-09-17 — Alerta de expirare: e-mail dedicat

### Changed

- **Every reminder is now a real e-mail**, not a plain-text fallback: `fiscal.deadline` names the declaration and its period and offers the create button (or the calendar when Storno does not build that form), `dosar.deadline` shows the case file and its next step, `partner.status_changed` lists what changed at ANAF or VIES with the partner's identifier and the date of the check. Each turns red on the last day and links to the right page of the right company.
- **The `expiry.due` reminder is now a real e-mail**, not a plain-text fallback: the subject line names the document, and the message shows the vehicle, the document, its number and issuer, the expiry date and the company, with a button that opens the vehicle (or the list when the item is not tied to one). It turns red on the last day. The notification payload gained `vehicle`, `label`, `kindLabel`, `number`, `provider` and `expiresAtLabel`, so the app and the push message carry the same details.

## 2026-09-15 — Importuri: Uber, Glovo, Tazz, WooCommerce, PrestaShop, casă de marcat A4200

### Added

- **Platform statements** — `POST /api/v1/import/upload` accepts `importType: platform_sales` with source `uber`, `bolt`, `glovo` or `tazz`. The weekly statement or orders export becomes one sales invoice to the platform per group plus the platform's commission as a purchase invoice; `importOptions.groupBy` = `week` (default), `day` or `order`, and `platformName` / `platformCif` / `platformCountry` override the platform entity. A commission from an EU platform is a reverse-charge purchase (`AE`, services art. 278) for a VAT-paying company, a plain expense otherwise.
- **Web shop orders** — sources `woocommerce` and `prestashop` with `importType: invoices_issued` turn one order into one issued invoice (`WC-…` / `PS-…`), create the customer as a client (CUI / CNP / billing address, or *Persoană fizică* when the export has no name) and take the lines from the export's line-item cell. Orders whose status is not paid / completed are skipped unless `importOptions.includeAll` is set; a gross-only total is split with the company's default VAT rate.
- **Fiscal cash register** — source `cash_register` with `importType: receipts` reads the A4200 XML a cash register exports for ANAF (one day per file, or a `.zip` with a month) and creates one issued receipt per bon, keeping its fiscal identifier and the device serial, splitting payments into cash / card / other and creating one line per VAT level. The Z report feeds a daily summary on the job (`summary.days[]`); `importOptions.vatGroups` maps the register's VAT groups to rates and `cashRegisterName` names the device.
- **Templates and summaries** — `GET /api/v1/import/template?importType=&source=` returns the template in the platform's own column layout, the import job gained a `summary` field, and `POST /api/v1/import/{id}/revert` now also deletes the receipts an import created. MCP: `import_upload` / `import_template` / `import_execute` cover the new sources and options and `import_revert` undoes a job. See [Imports](/api-reference/import/overview).

### Fixed

- Invoice imports whose mapper reports the direction as `issued` / `received` (eMAG, Bolt invoices, the new shop exports) now store the direction and link the client; before, those invoices were saved without a direction.

## 2026-09-15 — Parc auto și alerte de expirare

### Added

- **Fleet (parc auto).** `GET/POST /api/v1/vehicles`, `GET/PATCH/DELETE /api/v1/vehicles/{id}` and `GET/POST /api/v1/vehicles/{id}/expiries` keep the company's vehicles (plate, VIN, make, model, year, fuel, ownership own / leasing / rented, driver, active) with, per vehicle, the next expiry and the counts of expired / due / valid documents.
- **Expiry items.** `GET/POST /api/v1/expiries`, `GET/PATCH/DELETE /api/v1/expiries/{id}`, `GET /api/v1/expiries/upcoming?days=60`, `GET /api/v1/expiries/kinds` and `POST /api/v1/expiries/{id}/renew` track everything the company must renew on a date: vehicle documents (`rca`, `itp`, `rovinieta`, `casco`, `tahograf`, `extinctor`, `trusa_medicala`, `licenta_transport`, `copie_conforma`, `leasing`) and company-level items (`certificat_digital`, `contract`, `autorizatie`, `other`). Each item carries `daysLeft` and `status` (`ok`, `due` inside `remindDaysBefore`, `expired`, `renewed`). Renewing creates the next item (the kind's usual validity added to the old expiry unless a date is given) and closes the old one, kept as history (`renewedFromId`).
- **Reminders.** New notification `expiry.due` (e-mail, in-app and push by default) sent to the company members at `remindDaysBefore` days (30 by default), then 7 and 1 days before and on the day, once per threshold; a changed date restarts them. Daily at 08:25 (`app:notifications:expiries --dry-run --date=`).
- Web: pages `/vehicles` (list with next-expiry badges, vehicle detail with its expiries and the renew action) and `/expiries` (all items, filter by kind / vehicle, expired first), dashboard widget "Parc auto: expirări". App: menu "Parc auto" with the vehicle list, detail and renew sheet; the `expiry.due` notification opens the vehicle. MCP: `vehicles_list/get/create/update/delete`, `expiries_list/upcoming/create/get/update/renew/delete`. See [Fleet](/api-reference/fleet/overview).

## 2026-09-15 — D406 SAF-T

### Added

- **D406 (SAF-T) generated from Storno's data.** `POST /declarations` accepts `type: d406` and builds the whole `AuditFile` for the period (monthly or quarterly, following the VAT period): header with the company, its VAT registration and bank accounts, the chart of accounts used, customers and suppliers identified the way ANAF requires (`00` + CUI, `01`/`02` + country + VAT number, `03` + CNP, `04` + a company-assigned code), the VAT tax codes, units of measure and products, a general ledger derived from the documents with a fixed account mapping (4111 / 401, 707 / 7015, 604 / 628, 4426 / 4427, 5121 / 5311) and the source documents — sales invoices, purchase invoices and payments. `GET /declarations/{uuid}/xml` returns the file and `POST /declarations/{uuid}/validate` runs it through ANAF's own D406 validator. `data.warnings` lists what an accountant still has to add: opening balances, entries without a document, stock and fixed assets. See [Create declaration](/api-reference/declarations/create).
- **The fiscal calendar files SAF-T from Storno**: the `D406` item now carries `declarationType: d406`, so the deadline links to the create dialog like the other returns and counts as filed once a D406 for the period is submitted. MCP: `declarations_create` / `declarations_list` accept `d406`.

## 2026-09-15 — Fiscal calendar: rental-contract deadlines

### Added

- **Deadlines from the dosare.** `GET /fiscal-calendar` (and the dashboard card, reminders, MCP `fiscal_calendar`) now lists, for every active rental-contract dosar: `C168` — the 30-day registration / amendment / termination deadline the dosar carries until ANAF accepts the filing; `D212_ESTIMAT` — for a natural person, the estimated Declarația unică due 30 days after a new contract starts; `CONTRACT_END` — the contract's end date, to prepare the addendum or the termination. These items carry `dosarId` / `dosarTitle` and `appliesBecause: rental_contract`; the web page and the app link them to the dosar. C168 reminders keep coming from the dosar (30/7/1/0 days) and are not duplicated by the fiscal reminders. See [Fiscal calendar](/api-reference/fiscal-calendar/overview).

## 2026-09-15 — Dosare: C168 acceptată

### Changed

- **Filing a C168 through the agent** — `GET /declarations/{uuid}/prepare?operation=submit` now renders the DUK PDF with the attachment zip (the scanned contract) exactly like `GET /declarations/{uuid}/pdf`; previously the portal upload of a C168 failed with `500` because the PDF was built without the zip. The upload index is read even when the portal's answer wraps "Indexul este" over a line break.
- **Dosar follow-up on acceptance** — when ANAF accepts a C168 filed from a dosar, the dosar's next step becomes "Înregistrat la ANAF (index …)" and the 30-day deadline is cleared (a termination closes the dosar); an accepted D212 clears the 25 May deadline. The dosar page shows the coded addresses remembered from the C168 as readable lines.
- New console command `app:declarations:check-status [ids]` re-queues the ANAF status check for processing declarations that carry an upload index.
- **Attachments are no longer echoed back.** `data.attachments` of a declaration (the scanned contract of a C168) is returned as `{name, size, mime, stored: true}` by every declaration response instead of the full base64 content, which weighed several megabytes per read. `PATCH /declarations/{uuid}` accepts that same shape back and keeps the stored files; send `contentBase64` only to add or replace a file, and omit a name to drop it.

## 2026-09-15 — Decizia de numerotare

### Added

- **Numbering decision (decizia de numerotare)** — the yearly internal decision required by OMFP 2634/2015 that names the person responsible for allocating document numbers and lists, per document type, the series and the number range allocated for the year. Built from the company's document series (first number = the first number issued that year or the next free one, planned last number = first + `rangeSize` − 1, extended to the highest number already issued). `GET /document-series/numbering-decision` returns it as JSON, `GET /document-series/numbering-decision.pdf` as a print-ready Romanian PDF (title, legal basis, table, signature block); options `year`, `decisionNumber`, `decisionDate`, `responsible`, `rangeSize`. Web: button "Decizie de numerotare" on the document series settings page. MCP: `document_series_numbering_decision` (JSON, or `outFile` for the PDF). See [Numbering decision](/api-reference/document-series/numbering-decision).

## 2026-09-15 — Partner verification and rules

### Added

- **Partner verification (ANAF / VIES).** `POST /api/v1/clients/{uuid}/verify`, `POST /api/v1/suppliers/{uuid}/verify` and the bulk `POST /api/v1/partners/verify-all` check a partner against ANAF (Romanian companies: VAT registration, VAT on collection with its period, inactive taxpayer, RO e-Factura register) or VIES (EU partners) and store the snapshot on the client / supplier (`vatStatusCheckedAt`, `vatRegistered`, `vatOnCollection`, `vatOnCollectionFrom/To`, `inactive`, `efacturaRegistered`, `viesValid`, `verificationNotes`). Partners are re-checked automatically every day at 06:40 once their last check is older than 30 days; a partner that becomes inactive, loses its VAT registration, moves to VAT on collection or fails VIES triggers the new `partner.status_changed` notification (e-mail on by default). Registry outages never fail a request: the previous snapshot is kept and the check is retried. See [Verify partner](/api-reference/clients/verify).
- **Partner rules on clients.** `status` (`active` | `warning` | `blocked`), `creditLimit` and `affiliated` are accepted by create / update and returned in list and detail. A blocked client cannot be picked on the invoice form and `POST /invoices/{id}/issue` refuses it with `422`; a credit limit makes the issue response carry a `warning` (`credit_limit_exceeded`, with the outstanding balance and the projected one) without refusing the invoice. Suppliers carry `affiliated` too, and the D394 populator sets `prsAfiliat = 1` when an affiliated partner is declared.
- MCP tools `partner_verify` and `partners_verify_all`; `clients_create` / `clients_update` accept `status`, `creditLimit`, `affiliated`; suppliers accept `affiliated`.

## 2026-09-14 — D394 rebuilt on the current form

### Changed

- **D394 (declarația informativă 394)** is generated again from scratch for the form in force (schema v5): partner rows (`op1`) per partner type, operation type and rate with whole-lei rounding, the `rezumat1` / `rezumat2` summaries with exactly the attribute groups ANAF's validator demands, the invoice series block (`serieFacturi` tip 1 / 2), the `informatii` block (partner counts, invoices issued, VAT per rate for VAT on collection, refund flags) and the `totalPlata_A` control sum. Private persons without CNP are declared by county, RO suppliers not registered for VAT as `N`, EU / non-EU partners by VAT number. Reverse charge and purchases from private persons (which need the goods-code breakdown) are reported in `data.warnings` instead of being guessed. The XML passes ANAF's validator (DUKIntegrator). See [Create declaration](/api-reference/declarations/create#d394-declaratia-informativa-394).

### Fixed

- The previous D394 populator used rates 19 / 9 / 5 %, invented attributes (`nrParteneri`, `nrT`, `d_rec`) and was rejected by the ANAF validator.

## 2026-09-14 — D301 and D398 populated from invoices

### Added

- **D301 (decont special de TVA)** is now built from the received invoices of companies not registered for VAT: intra-community goods (section 1), services from the EU (section 4 with the 4.1 sub-total) and from outside the EU (section 4), VAT self-assessed at the standard rate in whole lei, the invoice's currency and exchange rate per row, the header and the payment reference the ANAF validator requires. `POST /declarations` with `type: d301`; see [Create declaration](/api-reference/declarations/create#d301-decont-special-de-tva).
- **D398 (OSS, regimul UE)**, new type `d398` (quarterly): special-regime art. 314–315 sales to consumers in other member states grouped per state of consumption, supply type and VAT rate, amounts in EUR, VAT at the destination state's rate, nil return when there is nothing to declare; validated with ANAF's D398 validator. See [Create declaration](/api-reference/declarations/create#d398-declarația-specială-de-tva--oss-regimul-ue). MCP: `declarations_create` accepts `d301` and `d398`.
- **D301 / D398 detail page** on the web: D301 shows the operations table (section, supplier, document, amount and currency, exchange rate, base and VAT in lei) with the totals per section; D398 shows one card per member state of consumption with its supplies (goods / services, standard / reduced rate, taxable amount and VAT in EUR) and the EUR rate used. **D398 exchange rate**: RON invoices are converted at the ECB reference rate of the last day of the quarter (or the next publication day), reported in `data.eurRate`; until the quarter ends the BNR rate of the day is used and the `EUR_RATE_FALLBACK` warning (replacing `EUR_RATE_APPROXIMATE`) asks to regenerate the return before filing.

## 2026-09-14 — Fiscal calendar with deadline reminders

### Added

- **Fiscal calendar**: `GET /fiscal-calendar` lists the declarations a company has to file in the next `days` days (D300, D390, D394, D301, D100, D112, SAF-T, D212, annual financial statements), derived from the company's profile and invoices, with the due date moved past weekends and Romanian legal holidays and a `due` / `overdue` / `filed` status read from the filed declarations. `GET /fiscal-calendar/all` gives the same across every company the caller can see. See [Fiscal calendar](/api-reference/fiscal-calendar/overview). Web: a *Calendar fiscal* page and dashboard widget (individuals included); MCP: `fiscal_calendar` (storno-cli 1.0.44).
- **Company**: `vatPeriod` (`monthly` | `quarterly`, default monthly), `incomeTaxPeriod` (`monthly` | `quarterly`, default quarterly) and `hasEmployees` in `GET` / `PATCH /companies/{uuid}` and in the web settings; the calendar rules follow them.
- **Notification `fiscal.deadline`**: 7, 3 and 1 days before an unfiled deadline, to every member of the company, with `data.code`, `data.dueDate`, `data.declarationType`, `data.period`, `data.companyId`; e-mail on by default, listed in the notification preferences under *Fiscal calendar*.

## 2026-09-14 — Customer statements (situație clienți) with aging bands and e-mail

### Added

- **Customer statement**: `GET /clients/{uuid}/statement` lists a client's unpaid outgoing invoices as of a date (total, paid, outstanding, days overdue), the balance and the outstanding amount split into aging bands (current, 1–30, 31–60, 61–90, 91–120, 121–180, over 180 days); `GET /clients/{uuid}/statement.pdf` renders it as a PDF. See [Customer statement](/api-reference/clients/statement).
- **`GET /clients/statements`**: every client with a positive balance, sorted by balance, with company-wide aging totals.
- **`POST /clients/{uuid}/statement/email`** and **`POST /clients/statements/email`** (bulk, with `minBalance` and `dryRun`): e-mail "Facturi neachitate {company}" with the invoice list, the total to pay, the company IBANs, an optional message and the PDF attached, through the invoice e-mail pipeline (`EmailLog` category `statement`, outbound guard, unsubscribe). An e-mail template with category `statement` overrides the subject/body.
- Web: "Situație facturi" card on the client page (aging, unpaid invoices, send by e-mail, download PDF) and "Trimite situația tuturor clienților cu sold" on the clients list. MCP: `client_statement`, `client_statements`, `client_statement_email`.

## 2026-09-14 — D300 rebuilt on the current form

### Changed

- **D300 (decont de TVA)** is generated again from scratch for the form in force: 21 % / 11 % rows, the 08–12/2025 transitional rows for 19 / 9 / 5 %, regularisation rows for old rates and for supplier invoices dated before the period, reverse charge self-assessed on both sides (rows 5 / 7 / 12 with their deductible mirrors), row-level rounding to whole lei and all totals. `data.rows` now uses ANAF's attribute names (`R9_1`, `R17_2`, …); the header carries the declarant, CAEN, bank account, `tip_decont`, checkboxes and the computed payment reference `nr_evid`, so the XML passes ANAF's validator (DUKIntegrator). See [Create declaration](/api-reference/declarations/create#d300-decont-de-tva).
- **Company**: new `caenCode` (4 digits) in the API, the web settings and the mobile app; required by the D300 header.

### Fixed

- The previous D300 populator used rates 19 / 9 / 5 % and row keys that no longer match the form, and its XML was rejected by the ANAF validator (missing header attributes, `d_rec` unknown).

## 2026-09-14 — Received e-Facturi: supplier product memory, VAT rounding, message to the issuer

### Added

- **Supplier product memory**: lines of received e-Facturi are matched to products by the supplier's barcode (BT-157), article code (BT-155) and description, learned on every sync and confirmed when you pick a product on a received invoice; see [Received invoices](/concepts/anaf-integration#received-invoices-product-matching-and-messages-to-the-issuer). The identifiers are kept on the line (`productCode`, `buyerItemIdentification`, `standardItemIdentification`).
- **`POST /invoices/{uuid}/efactura-message`**: message to the issuer of a received invoice through SPV (ANAF RASP), recorded as the `efactura_message_sent` event. MCP: `invoices_efactura_message` (storno-cli 1.0.43).
- **Units of measure**: 16 more units (cutie, pereche, g, t, ml, cm, km, mp, mc, min, sapt, an, kWh, serv, %) in `GET /defaults/invoice` and the apps.

### Changed

- Line VAT on received invoices: a difference under 3 (document currency) between the recomputed lines and the issuer's `TaxSubtotal` is placed on the largest line of that rate, so lines add up to the declared VAT.
- e-Factura XML: category `E` on invoices under the special regimes art. 311 / art. 312 now carries `VATEX-EU-309` / `VATEX-EU-F` with the matching reason text (was `VATEX-EU-132` for every exemption).

### Fixed

- Unit `pachet` was sent to ANAF as `PK`, which is not a UN/ECE Recommendation 20 code; it is now `XPK` (older stored values are rewritten on generation).

## 2026-09-14 — Cloud certificates in the Storno Agent

### Added

- **Storno Agent 1.8.0**: certificates are listed with a `kind` (`token`, `cloud`, `software`) and, on Windows, the key `provider`. Cloud certificates (Trans Sped EasySign, certSIGN / DigiSign cloud) are used without a PIN: the vendor app approves each operation, requests wait up to three minutes for it. `POST /pin` answers `pinless: true` for them; automatic SPV monitoring refuses cloud certificates. Overrides in `config.json`: `cloudCertificateIds`, `cloudCertificateProviders`. See [Cloud certificates on Windows](/agent#cloud-certificates-on-windows-trans-sped-easysign-certsign-cloud-digisign-cloud-agent-180).
- **MCP (storno-cli 1.0.42)**: `agent_certificates` returns `kind` and `provider`; `agent_sign_pdf`, `agent_submit_declaration_pdf` and `declarations_file_via_agent` skip the PIN requirement for cloud and software certificates.

## 2026-09-14 — StareD112 on every host, filings made elsewhere

### Added

- **StareD112 fallback hosts** — declaration status and recipisa are asked from `www.anaf.ro`, `stare.anaf.ro` and `epatrim.anaf.ro` in turn (the first was down for days in September); `GET /api/v1/public/declarations/status/{index}/{cui}` reports the `host` that answered and takes `?ghiseu=1` for a counter registration number. Status checks now run on the async transport with 5-minute retries instead of at once. MCP: `anaf_declaration_status` with `ghiseu`.
- **Declarations made elsewhere, filed by Storno** — `POST /api/v1/declarations/upload` takes the ANAF PDF produced by DUKIntegrator, by the filled ANAF form or by another program besides XML (the embedded XML is read); uploaded documents are now validated and filed exactly as uploaded instead of being regenerated from their attributes (child elements were lost before). Web: the upload drop zone takes PDFs. MCP: `declarations_upload`. See [upload](/api-reference/declarations/upload).
- **ANAF form versions watched** — `GET /api/v1/public/declarations/form-versions` reads DUKIntegrator's manifest daily (`app:anaf:form-versions`), records every form's validator/PDF version and when it changed, flags Storno forms changed in the last 30 days and validators installed behind ANAF; notice on the declarations page. MCP: `declaration_form_versions`. See [form versions](/api-reference/public/declaration-form-versions).
- **Filings made outside Storno** — `PATCH /api/v1/declarations/{uuid}` with `filedExternally: {index, ghiseu}` records a declaration filed on the portal by hand, from another program or at the counter; Storno follows its state and fetches the recipisa. Web: *Depusă în altă parte* on the declaration page. MCP: `declarations_update` with `filedExternally`.

## 2026-09-08 — dosare (case files), D212 from Storno, deadline reminders

### Added

- **Individual persons as companies** — `POST /api/v1/companies` with `type: "individual"`, `cnp`, `name`, `city`, `state` adds a persoană fizică (CNP checked, nothing fetched from ANAF, never a VAT payer); `type` / `isIndividual` on every company response, `refresh-anaf` refused with `400 INDIVIDUAL`, a CNP given as `cif` refused with `422 CNP_NOT_CIF`. The D212 prefill of a person carries their CNP; the rental portfolio reports `landlordIsCompany` from the company type. `company.cif` is now BIGINT. Web and mobile: *Firmă (CUI) / Persoană fizică (CNP)* when adding a company. MCP: `companies_create` with `type`, `cnp`, `name`, `address`, `city`, `state`. See [create company](/api-reference/companies/create).
- **Drag and drop imports** — the bank statements, borderou and marketplace pages take files dropped anywhere on the page: the import opens with the file attached and the bank account preselected (the only one, or the one used last time); several files dropped together are imported one after another with the same settings.
- **An individual person's dashboard and pages** — for a company of type `individual`, `GET /api/v1/dashboard/widgets/catalog` and `/config` return only the widgets about them (`dosare-actions` first, sync state, amounts to pay, expenses, activity, recent invoices; `audience: individual`), `PUT /config` drops the others (it refused them until 2026-12-12); new widget `dosare-actions` (what to do with ANAF) for every company, hidden by default for companies. Web and mobile hide the selling pages for a person (recurring/proforma invoices, delivery notes, receipts, products, sales and VAT reports, series, categories, VAT rates, PDF and email templates, POS) and the onboarding checklist becomes company → ANAF → first dosar → SPV sync.
- **SPV requests for a CNP** — `GET /api/v1/spv/requests/types` returns the list the SPV form offers the company's identifier (a CNP sees the person types: D212, `Duplicat declaratie unica`, `Adeverinte Venit`, `Istoric declaratii PF`, `Venituri Formular Banca`, `Detalii neconcordante D112 REVISAL`, C168, fișa rol…; a CUI the company ones), with `audience` per type and `?all=1` for the whole catalog; `prepare` refuses a type outside that list and applies the form's period rules for website-form types. MCP: `spv_request_types` takes `companyId` / `all`. See [SPV requests](/api-reference/spv/requests).
- **CNP wherever the company is an individual person** — the web app, the mobile app and the PDF documents (invoice, storno, proforma, aviz, bon fiscal) label the company's identifier `CNP` instead of `CIF`/`CUI` when the company has `type: individual`; a 13-digit party identifier on an invoice reads `CNP` too.
- **Expired e-Factura messages** — ANAF stops serving a message's file 60 days after publishing it and answers the download with a plain-text refusal; the sync now records such messages with status `expired` (plain-language explanation in `errorMessage`, `expired` count in the sync result) instead of logging an error on every run. Typical on the first sync of a person's SPV with a long window.
- **Mobile: dosare and links** — the app gets the case files (actions feed, rental portfolio, list with deadlines, detail with the linked client, billing with the tenant and timeline) and the *Legături* card on client, supplier, invoice, recurring invoice and SPV message screens; filing stays on the web, where the certificate is.
- **Related records** — `GET /api/v1/related/{type}/{id}` for `client`, `supplier`, `invoice`, `recurring_invoice`, `declaration`, `spv_document`, `spv_request`, `dosar`: everything in the company connected to that record, grouped, each item with its status, date and page. Dosare now carry `client` / `supplier` (`{id, name}`), linked by the tenant's CUI or CNP on create and edit or set with `PATCH` `clientId` / `supplierId` (null unlinks), and `GET /api/v1/dosare?clientId=&supplierId=` filters by them; tenant matching also accepts a client's CNP. The web app shows a *Legături* card on the client, supplier, invoice, recurring invoice, declaration, SPV message and dosar pages, and the dosar links to its client (pick or unlink from the page). MCP: `related_get`. See [related records](/api-reference/related/overview).

- **Storno Agent 1.7.8 — remembered PIN** — `POST /pin`, `GET/DELETE /pin/{certificateId}` on the local agent keep the certificate PIN in the OS secure store (Keychain, DPAPI, libsecret) after checking it on the token; `GET /certificates` reports `pinStored` and `secretStore`. Requests to `/proxy`, `/batch`, `/sign`, `/sign-and-submit`, `/batch-sign-and-submit`, `/spv-web-request` and monitor enrollment may omit `pin` when it is remembered. Web app: *Company → ANAF → Agent → Salvează preferința* remembers it permanently (badge + *Uită PIN-ul*). MCP: `agent_sign_pdf`, `agent_submit_declaration_pdf`, `declarations_file_via_agent` work without `pin`/`STORNO_AGENT_PIN` when the agent remembers it. The SPV monitor waits a minute after the computer wakes from sleep and retries "token not ready" errors (`pkcs11 engine::object not found`) before recording a failure.

- **Dosare** — `GET/POST /api/v1/dosare`, `GET …/actions`, `GET …/stats`, `GET/PATCH/DELETE …/{id}`, `POST …/{id}/attach|detach`, `POST …/annual-return`, `GET …/{id}/d212-prefill`, `POST …/{id}/d212`, `GET/POST …/{id}/document/{type}`: case files grouping declarations, SPV requests and ANAF messages around a rental contract, a filing year of the Declarația unică, the periodic returns or the fiscal standing; automatic linking of recipisas (by upload index) and answers (by `id_solicitare`) by the inbox sync; the "needs attention / at ANAF / new answers" feed; the rental portfolio with expected vs declared rent; the termination agreement and the sworn statement prefilled from the dosar. `dosarId` on declarations, SPV requests and SPV documents. MCP: `dosare_*` (12 tools). See [dosare](/api-reference/dosare/overview).
- **D212 and C168 filed from Storno** — declaration types `d212` and `c168` take the form input (`data.input`, schema from the public form spec) and, for C168, the attachments (`data.attachments`); prepare builds the XML with Storno's rules, validates with DUKIntegrator, renders the PDF with the zip and the agent files it. The D212 rent scenario is prefilled from the rental dosare. MCP: `declarations_create` (with `data`, `dosarId`), `declarations_update`, `declarations_file_via_agent` (prepare, sign, upload, record the index in one call).
- **Dosar files and C168 from the dosar** — `POST /api/v1/dosare/{id}/files` (contract scan, addendum, termination document), `GET …/c168-prefill`, `POST …/c168` (the C168 built from the dosar with the files as attachment, coded addresses remembered), `409 C168_IN_PROCESSING` on prepare while another C168 is at ANAF, `GET /api/v1/dosare/stats?format=csv`; two more documents from the dosar: `act_aditional_inchiriere` and `notificare_incetare_inchiriere`. MCP: `dosare_files_upload/download`, `dosare_c168_prefill/create`, `dosare_stats` with `csvOutFile`.
- **Dosare from ANAF's registry** — `GET/POST /api/v1/dosare/registry-proposals` reads the "Registrul contractelor de locațiune" extract (SPV answer or uploaded PDF), reconstructs each contract's state and matches it to existing dosare; `POST /api/v1/dosare/registry-import` creates the missing ones. MCP: `dosare_registry_proposals`, `dosare_registry_import`.
- **Manual filing** — `GET /api/v1/declarations/{uuid}/pdf` now produces the ANAF PDF on demand for drafts (`?inline=1` to view, `?refresh=1` to regenerate), so a person without the agent uploads it in SPV themselves; MCP `declarations_download_pdf`. See [download the ANAF PDF](/api-reference/declarations/download-pdf).
- **Billing with the tenant** — `GET /api/v1/dosare/{id}/billing` links a rental dosar to the tenant's client and supplier records by CUI: recurring invoice, issued invoices with paid / unpaid / overdue state, received invoices, investment compensation balance; the portfolio shows expected vs invoiced for company landlords and honours the rent start date and contractual increases. MCP `dosare_billing`.
- **Deadline reminders** — daily `app:dosare:remind` creates the yearly Declarația unică dosar for taxpayers with rental contracts and notifies 30, 7 and 1 days before a dosar deadline and on the day (`dosar.deadline` notifications). The C168 30-day deadline is set when a rental dosar is created.

## 2026-09-05 — declarations with your own AI, SPV requests, PDF signing

### Added

- **Public declaration tools** (no account, nothing stored): `POST /api/v1/public/declarations/validate` validates any ANAF declaration XML with ANAF's own DUKIntegrator validators, `GET /api/v1/public/declarations/status/{index}/{cui}` reads the processing state from StareD112, `GET /api/v1/public/anaf/nomenclator/*` serves county, locality and street codes from a local mirror. Designed for AI assistants working through the MCP server: the assistant reads the user's documents locally and only asks Storno to validate, look up codes and check status.
- **Declaration forms for AI assistants** — `GET /api/v1/public/declarations/forms`, `GET …/forms/{type}` (specification: input schema, XSD attributes, ANAF rules, example; `?xsd=1`), `POST …/forms/{type}/build` (XML + Storno rules + DUKIntegrator + ANAF's online validator) and `POST /api/v1/public/declarations/pdf` (DUK PDF with the attachment zip embedded). Forms: C168 rental contracts and D212 Declarația unică (rent-income scenario with tax and CASS computed like ANAF's web form). MCP tools `declaration_forms`, `declaration_form_spec`, `declaration_build`, `declaration_pdf`.
- **Legal documents** — `GET /api/v1/public/documents` and `POST /api/v1/public/documents/{type}` generate a rental termination agreement (`conventie_incetare_inchiriere`) or the landlord's sworn statement for C168 (`declaratie_incetare_contract`) as PDF + HTML from structured fields.
- **SPV requests** — `GET /api/v1/spv/requests/types`, `POST /api/v1/spv/requests/prepare`, `POST /api/v1/spv/requests/{uuid}/agent-result`, `GET /api/v1/spv/requests`, `DELETE /api/v1/spv/requests/{uuid}`: file requests to ANAF (fiscal record, registry extracts, C168 register, account statements …) through the agent. Types the web service does not accept (for example C168) go through ANAF's website form automatically.
- **SPV summaries** — every SPV document now carries `summary` (Romanian) and `summaryEn`, a plain-language explanation of what the document is and what to do; `GET /spv/documents/stats` returns `lastSyncedAt`.
- **Storno Agent 1.7.6** — unattended SPV monitoring with the PIN in the OS secure store, `POST /sign` for signing PDFs one by one or in bulk (optional visible signature box), `POST /sign-and-submit` to the e-guvernare portal, batch PDF downloads. MCP tools `agent_sign_pdf`, `agent_submit_declaration_pdf`, `document_generate`, `anaf_declaration_status`, `anaf_nomenclator_*`, `spv_request_*` in `storno-cli` 1.0.25.

### Changed

- **Certificate operations require the PIN** — SPV sync, SPV requests, declaration uploads and monitoring refuse to run without it (`PIN_REQUIRED`); the PIN is never sent to Storno.
- **OAuth-based declaration status sync** is retired: `POST /declarations/sync` without the agent returns `409 AGENT_REQUIRED`.
- SPV message dates (`data_creare`, day-first `DDMMYYYYHHMMSS`) are parsed correctly; existing rows were repaired.

## 2026-09-04 — security hardening

### Changed

- **Document emails** — `POST /invoices|delivery-notes|receipts/{uuid}/email` now require every recipient (`to`, `cc`, `bcc`) to be a client of the company (or the company's / sender's own address), cap recipients at 5, apply per-user burst and per-organization daily limits, and reject phishing-style content. New error codes: `EMAIL_RECIPIENT_NOT_CLIENT`, `EMAIL_TOO_MANY_RECIPIENTS`, `EMAIL_RATE_LIMIT`, `EMAIL_DAILY_LIMIT`, `EMAIL_CONTENT_BLOCKED`.
- **Company scoping** — `X-Company` / `?company` must reference a company of the caller's organization; other ids return `404`. Every uuid-addressed document, supplier, and email template route returns `404` for entities outside the organization. `clientId`, `productId`, and `templateId` in request bodies must belong to the same company.
- **Monthly invoice limit** — enforced on every invoice creation path (conversions, recurring, storno) per organization, not only on `POST /invoices`.
- **Plan gates** — `402 PLAN_LIMIT` is now returned consistently for PDF on all document types, bank statements (borderou), payment links (Stripe Connect and share-link `pay`), recurring invoices, webhooks (update/test/retry), email templates, import follow-up steps, backup download, member reactivation, company restore, and realtime tokens.
- **Rate limits** — invitations (10 pending per organization, 10 sends per hour), password reset and confirmation resend (3 per email per hour), share links (30 per 10 minutes per token), storage and webhook tests (10 per 10 minutes), ANAF/VIES lookups (30 per minute), and a per-organization ANAF budget (60 per minute).
- **Outbound URLs** — webhook URLs must be public HTTPS on port 443; storage endpoints, SMTP hosts, and SDI endpoints must resolve to public addresses.
- **Realtime** — `POST /centrifugo/subscription-token` only issues tokens for the caller's own user channel and companies.
- **PDF templates** — `customCss` is validated (no `<`, `url()`, `@import`, escapes); `fontFamily` must match a simple font-name pattern. Company logos accept PNG, JPG, and WEBP only.
- **Registration** — email is validated, names are limited to 60 characters and may not contain links, line breaks, or email addresses.
- **CSV exports** — cells starting with `=`, `+`, `-`, `@` are prefixed with `'` to neutralize spreadsheet formulas.

## 2026-06-02

### Changed

- **Stripe App refunds** — refunding a Stripe payment now issues a storno reversal of the original e-invoice (negated quantities, inheriting the original series, document type, and per-line VAT rates) instead of a synthetic single-line credit note. A full refund reverses the whole invoice; a partial refund reverses proportionally. Surfaced in the app's **Payment Detail → Refunds** section.

## 2026-04-26 — v2.7.0

### Added

- **Refund receipts** — `POST /receipts/{uuid}/refund` issues a counter-receipt that mirrors lines as negative and inverts payment amounts. Supports full or partial refunds via the `lineSelections` body field; multiple partial refunds against the same parent are allowed until the per-line quantity pool is exhausted. Cancelling a refund releases its quantities back to the pool.
- **Receipt linkage fields** — `Receipt.refundOf` (slim `{id, number}` reference to the parent receipt) and `Receipt.refundedBy` (array of slim refs to active refund receipts; cancelled refunds are excluded).
- **Idempotency keys for receipts** — `Receipt.idempotencyKey` (unique varchar 255) accepted via the `Idempotency-Key` HTTP header (preferred) or the `idempotencyKey` body field. Repeat submissions with the same key return the originally-created receipt instead of duplicating. Used by mobile POS for safe offline retries and ambiguous-timeout recovery.
- **Product categories** — new `ProductCategory` entity with `name`, `color`, `sortOrder`. Full CRUD under `/product-categories`. Optional FK on `Product.category` with `ON DELETE SET NULL`. Used as fallback swatch and grid grouping on the POS.
- **Product fields** — `Product.color` (optional hex swatch shown on the POS product grid; mobile clients fall back to a deterministic palette derived from the product UUID when null) and `Product.sgrAmount` (Romanian SGR / Sistem Garantie-Returnare deposit per unit, e.g. `"0.50"` for plastic beverage bottles; the deposit is VAT-exempt and appears as a separate auto-managed line on POS receipts).
- **Cash register endpoints** — `GET /cash-register/balance`, `GET /cash-register/ledger`, and full CRUD on `/cash-register/movements` (deposits, withdrawals, miscellaneous adjustments). Bank accounts gain `type=cash` with `openingBalance` + `openingBalanceDate` to back the till.

### Changed

- `Idempotency-Key` HTTP header now takes precedence over the body `idempotencyKey` field when both are sent (fixes inverted precedence in earlier preview).
- Refund receipts inherit `internalNote`, `cashRegisterName`, `fiscalNumber`, and customer fiscal data from the parent receipt.
- Receipt detail PDFs render `BON DE RAMBURSARE` instead of `BON FISCAL` for refund receipts (ro/en/fr/de translations included).

## 2026-02-16

### Documentation

- Published comprehensive API documentation covering all endpoints
- Added object reference for all entity types
- Added concept guides for multi-tenancy, ANAF integration, document lifecycle, series numbering, and recurring invoices

## v1 (Current)

### Features

- **Authentication** — JWT tokens, refresh tokens, Google OAuth, WebAuthn passkeys
- **User Management** — Registration, password reset, email confirmation, profile management, account deletion
- **Organizations** — Multi-tenant with role-based memberships (Owner, Admin, Accountant, Employee)
- **Companies** — Multi-company support with ANAF CIF validation
- **Invoices** — Full lifecycle: create, issue, submit to ANAF, cancel, restore
- **Proforma Invoices** — Create, send, accept/reject, convert to invoice
- **Delivery Notes** — Create, issue, cancel, convert to invoice
- **Credit Notes** — Create and submit as corrective invoices
- **Recurring Invoices** — Scheduled automatic invoice generation with flexible frequencies
- **Payments** — Record, track, and manage payments per invoice
- **ANAF Integration** — OAuth token management, e-Factura sync, XML validation, digital signature verification
- **PDF Generation** — Professional PDF invoices from UBL XML
- **Email** — Send invoices with PDF/XML attachments, customizable templates
- **Export** — CSV and ZIP export of invoices
- **Reports** — VAT reports by period
- **Notifications** — In-app, email, and push notifications with preferences
- **Real-time** — WebSocket updates via Centrifugo
- **Exchange Rates** — BNR exchange rates with currency conversion
- **Admin** — Super admin platform management endpoints

### API Conventions

- All endpoints under `/api/v1/`
- JWT Bearer authentication
- Multi-company context via `X-Company` header
- JSON request/response bodies
- UUID resource identifiers
- Paginated list responses with `page`, `limit`, `total`, `pages`
