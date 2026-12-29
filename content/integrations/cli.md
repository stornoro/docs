---
title: CLI / MCP Server
description: Use the Storno.ro MCP server to manage invoices through AI assistants like Claude Code, Cursor, and Windsurf.
---

# CLI / MCP Server

The Storno CLI is a [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server that exposes the full Storno.ro API as AI-callable tools. It lets you manage invoices, clients, payments, and e-invoice submissions through natural language in any MCP-compatible AI assistant.

## Features

- **More than 350 tools** covering invoicing, e-Factura, SPV, tax declarations, case files, insights and reports
- Works with **Claude Code**, **Claude Desktop**, **Cursor**, **Windsurf**, and any MCP client
- Automatic JWT token refresh
- Multi-company support with context switching
- File uploads and binary downloads (PDF, XML, exports)

## Hosted Server (recommended)

The fastest way to get started — no installation, no API keys. Storno hosts a public MCP server at **https://mcp.storno.ro/mcp** with OAuth authentication.

Visit **[mcp.storno.ro](https://mcp.storno.ro)** for setup instructions and a one-click "Add to Claude" button.

The server is listed in the official [MCP Registry](https://registry.modelcontextprotocol.io) as `io.github.stornoro/storno`, with both the hosted URL and the `storno-cli` npm package, so MCP clients and directories that read the registry can install it by name.

### What you can ask

Once connected, plain requests work. A few examples:

- "Emite o factura catre CUI 12345678 pentru 3 ore de consultanta la 250 lei ora, scadenta in 15 zile, si trimite-o in e-Factura."
- "Ce facturi primite din SPV n-am platit inca si cand sunt scadente?"
- "A crescut furnizorul X preturile anul acesta?" (supplier insights, `prices`)
- "Pregateste D300 pe noiembrie, valideaz-o si depune-o." The declaration is queued for the [Storno Agent](/agent), which files it with your qualified certificate and retries ANAF server errors on its own.
- "Am vreun mesaj nou de la ANAF in SPV? Rezuma-l."

### Claude (claude.ai)

1. Copy the URL: `https://mcp.storno.ro/mcp`
2. Go to [claude.ai/settings/connectors](https://claude.ai/settings/connectors)
3. Click "Add" and paste the URL
4. Authorize via OAuth

### Claude Code

```bash
claude mcp add storno --transport http https://mcp.storno.ro/mcp
```

### Cursor / Windsurf

```json
{
  "mcpServers": {
    "storno": {
      "url": "https://mcp.storno.ro/mcp"
    }
  }
}
```

### ChatGPT

ChatGPT connects to remote MCP servers through **Developer mode** (available on Plus, Pro, Business, Enterprise and Edu plans):

1. Open **Settings → Connectors → Advanced** and enable **Developer mode**
2. Back in **Connectors**, click **Create**
3. Name it `Storno`, set the MCP server URL to `https://mcp.storno.ro/mcp`, choose **OAuth** authentication and save
4. Sign in with your Storno account when ChatGPT asks
5. In a new chat, enable the Storno connector from the tools menu and ask, for example, *"List my unpaid invoices"*

ChatGPT asks for confirmation before running tools that change data (issuing, submitting, deleting).


### Codex

```bash
codex mcp add storno --url https://mcp.storno.ro/mcp
codex mcp login storno
```

`codex mcp login` opens the Storno sign-in in the browser.

### Claude Desktop

```json
{
  "mcpServers": {
    "storno": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://mcp.storno.ro/mcp"]
    }
  }
}
```

## Self-hosted / Token-based Setup

For self-hosted Storno instances or if you prefer using JWT tokens directly.

### Installation

```bash
npm install -g storno-cli
```

Requires Node.js 20 or later.

### Configuration

The CLI uses environment variables for authentication and configuration:

| Variable | Default | Description |
|----------|---------|-------------|
| `STORNO_BASE_URL` | `https://api.storno.ro` | API endpoint |
| `STORNO_TOKEN` | — | JWT access token |
| `STORNO_REFRESH_TOKEN` | — | Refresh token for automatic rotation |
| `STORNO_COMPANY_ID` | — | Default company UUID |
| `STORNO_EMAIL` | — | Email for auto-login on startup |
| `STORNO_PASSWORD` | — | Password for auto-login on startup |

### Authentication methods

**1. Pre-configured token** (recommended for production):

Set `STORNO_TOKEN` and optionally `STORNO_REFRESH_TOKEN`. The server auto-refreshes expired tokens.

**2. Auto-login on startup:**

Set `STORNO_EMAIL` and `STORNO_PASSWORD`. The server authenticates automatically when it starts.

**3. Interactive login:**

Call the `auth_login` tool from your AI assistant with your credentials.

### IDE Setup

#### Claude Code / Claude Desktop

Add to your MCP configuration (`~/.claude/claude_desktop_config.json` or project `.mcp.json`):

```json
{
  "mcpServers": {
    "storno": {
      "command": "storno-cli",
      "env": {
        "STORNO_TOKEN": "your-jwt-token",
        "STORNO_COMPANY_ID": "company-uuid"
      }
    }
  }
}
```

#### Cursor

Add to `.cursor/mcp.json` in your project:

```json
{
  "mcpServers": {
    "storno": {
      "command": "storno-cli",
      "env": {
        "STORNO_TOKEN": "your-jwt-token",
        "STORNO_COMPANY_ID": "company-uuid"
      }
    }
  }
}
```

#### Windsurf

Add to your Windsurf MCP settings:

```json
{
  "mcpServers": {
    "storno": {
      "command": "storno-cli",
      "env": {
        "STORNO_TOKEN": "your-jwt-token",
        "STORNO_COMPANY_ID": "company-uuid"
      }
    }
  }
}
```

## Tool Categories

The tools are organized into these categories ([TOOLS.md](https://github.com/stornoro/storno-cli/blob/main/TOOLS.md) lists every one):

### Authentication (7 tools)

| Tool | Description |
|------|-------------|
| `auth_login` | Authenticate with email and password |
| `auth_register` | Create a new user account |
| `auth_refresh` | Rotate expired JWT tokens |
| `auth_me` | Get current user profile |
| `auth_update_profile` | Update name, phone, timezone, password |
| `auth_forgot_password` | Request password reset email |
| `auth_reset_password` | Complete password reset with token |

### Companies (8 tools)

| Tool | Description |
|------|-------------|
| `companies_list` | List all companies with e-invoice sync status |
| `companies_get` | Get company details |
| `companies_create` | Create a company via CIF lookup, or an individual person (`type: individual` + CNP, name, city, county) — see [create company](/api-reference/companies/create) |
| `companies_update` | Modify company settings |
| `companies_delete` | Delete company and all data |
| `companies_upload_logo` | Upload company logo (PNG/JPG/SVG, max 2MB) |
| `companies_delete_logo` | Remove company logo |
| `companies_select` | Set active company context for the session |

### Invoices (23 tools)

| Tool | Description |
|------|-------------|
| `invoices_list` | Filter by status, date, client with pagination |
| `invoices_get` | Full invoice details with line items and payments |
| `invoices_create` | Create a draft invoice |
| `invoices_update` | Edit a draft invoice |
| `invoices_delete` | Delete a draft invoice |
| `invoices_issue` | Finalize and generate UBL XML + PDF |
| `invoices_submit` | Submit to e-invoice provider |
| `invoices_validate` | Pre-flight UBL validation (quick or full) |
| `invoices_cancel` | Cancel with reason |
| `invoices_restore` | Undo cancellation |
| `invoices_overdue_reminders` | Turn automatic overdue reminders off or on for one invoice |
| `invoices_pdf` | Download PDF (base64) |
| `invoices_xml` | Download UBL 2.1 XML |
| `invoices_email` | Send invoice with attachments |
| `invoices_bulk_email` | Queue the emails of up to 500 invoices |
| `invoices_bulk_email_status` | Follow a bulk send |
| `invoices_email_defaults` | Get pre-filled email subject/body |
| `invoices_email_history` | Track delivery status |
| `invoices_events` | Timeline of status changes |
| `invoices_attachments` | Download file attachments |
| `invoices_payment` | Toggle paid/unpaid status |
| `invoices_verify_signature` | Validate ANAF digital signature |
| `invoices_advance_payment` | Create advance/prepayment invoice |
| `invoices_correct_invoice` | Issue correction/debit note |

### Proforma Invoices (10 tools)

| Tool | Description |
|------|-------------|
| `proforma_invoices_list` | List draft quotes |
| `proforma_invoices_get` | Get proforma details |
| `proforma_invoices_create` | Create a draft quote |
| `proforma_invoices_update` | Modify a draft |
| `proforma_invoices_send` | Email to client |
| `proforma_invoices_accept` | Mark as accepted |
| `proforma_invoices_reject` | Mark as rejected |
| `proforma_invoices_convert` | Convert to regular invoice |
| `proforma_invoices_delete` | Remove draft |
| `proforma_invoices_pdf` | Download PDF |

### Recurring Invoices (7 tools)

| Tool | Description |
|------|-------------|
| `recurring_invoices_list` | List schedules |
| `recurring_invoices_get` | Schedule details |
| `recurring_invoices_create` | Define recurrence (daily/weekly/monthly/yearly) |
| `recurring_invoices_update` | Modify schedule |
| `recurring_invoices_delete` | Disable auto-generation |
| `recurring_invoices_pause` | Temporarily pause |
| `recurring_invoices_resume` | Resume after pause |

### Delivery Notes (8 tools)

| Tool | Description |
|------|-------------|
| `delivery_notes_list` | Track shipments |
| `delivery_notes_get` | Delivery details |
| `delivery_notes_create` | Create shipping document |
| `delivery_notes_update` | Modify draft |
| `delivery_notes_issue` | Finalize delivery note |
| `delivery_notes_delete` | Remove draft |
| `delivery_notes_pdf` | Download PDF |
| `delivery_notes_xml` | Download UBL XML |

### ANAF Integration (7 tools)

| Tool | Description |
|------|-------------|
| `anaf_status` | Check e-Factura token validity |
| `anaf_tokens` | List ANAF OAuth tokens by CIF |
| `anaf_create_token_link` | Generate device auth flow URL |
| `anaf_delete_token` | Revoke token |
| `anaf_validate_cif` | Verify token access for a CIF |
| `anaf_sync_trigger` | Manually trigger sync from ANAF SPV |
| `anaf_sync_status` | Check last sync timestamp and counts |

### ANAF SPV documents and requests (13 tools)

Everything ANAF sends a company through Spațiul Privat Virtual, plus requests to ANAF (fiscal record, registry extracts, C168 rent contract register, account statements). Syncing and requesting go through the [Storno Agent](/agent) with the certificate PIN; reading is plain API.

| Tool | Description |
|------|-------------|
| `spv_documents_list` / `spv_documents_get` | Archived SPV messages with category, severity and a plain-language summary in Romanian and English |
| `spv_documents_stats` | Totals, unread, pending PDFs, `lastSyncedAt` |
| `spv_documents_download` | The PDF ANAF attached |
| `spv_documents_mark_read` | Mark a message as read |
| `spv_document_upload` | Attach a PDF obtained elsewhere (for example a portal download) |
| `spv_sync_prepare` / `spv_sync_agent_result` | Two-step sync through the local agent: Storno prepares the ANAF calls, the agent runs them with the certificate, Storno ingests the answer |
| `spv_request_types` | Catalogue of SPV request types with required parameters and observations for legal entities |
| `spv_request_prepare` / `spv_request_agent_result` | File a request (web-service or ANAF website channel, chosen automatically) and record ANAF's registration id |
| `spv_requests_list` / `spv_request_delete` | Requests filed so far and their answers |

### Declarations (23 tools)

| Tool | Description |
|------|-------------|
| `declarations_list` / `declarations_get` / `declarations_create` / `declarations_update` / `declarations_delete` | Company declarations (D300, D390, D394, D406 …) |
| `declarations_recalculate` / `declarations_validate` | Rebuild figures from the ledgers, validate with ANAF's DUKIntegrator |
| `declarations_file_via_agent` (one call: prepare, sign, upload, record the index) / `declarations_prepare` / `declarations_agent_result` / `declarations_submit` | Sign and upload through the local agent; record ANAF's index. `declarations_create` also takes `d212` and `c168` with the form input in `data.input` |
| `declarations_sync` / `declarations_refresh_statuses` / `declarations_download_xml` | Statuses from StareD112 and the SPV inbox; the XML itself |
| `declaration_forms` / `declaration_form_spec` / `declaration_build` / `declaration_pdf` | Public: build a declaration from plain JSON (C168, D212 rent income), validate it with DUKIntegrator and ANAF's online validator, get the PDF with the attachment zip for upload — see [declaration forms](/api-reference/public/declaration-forms) |
| `declaration_form_versions` | Public: ANAF's current version of every form, what changed lately, whether this server's validators are behind — see [form versions](/api-reference/public/declaration-form-versions) |
| `declaration_validate_xml` | Public: validate any declaration XML (D212, C168, D177, D100 …) exactly as ANAF does, no account needed |
| `anaf_declaration_status` | Public: processing state of any portal filing by index + CUI/CNP |
| `anaf_nomenclator_judete` / `anaf_nomenclator_localitati` / `anaf_nomenclator_strazi` | Public: county, locality and street codes the XSDs require, from Storno's local mirror |

### Dosare — case files (12 tools)

| Tool | Description |
|------|-------------|
| `dosare_actions` | What needs attention: rejected filings with the reason, deadlines, contracts expiring, unread somații; what ANAF is processing; new answers — see [dosare](/api-reference/dosare/overview) |
| `dosare_stats` | Rental portfolio: properties, active and expiring contracts, monthly rent, expected vs declared rent per year |
| `dosare_list` / `dosare_get` / `dosare_create` / `dosare_update` / `dosare_delete` / `dosare_attach` | Manage case files and what they group; the tenant is linked to the client / supplier with the same CUI or CNP (`clientId` / `supplierId` to set by hand, filter the list by them) |
| `related_get` | Everything connected to one record (client, supplier, invoice, recurring invoice, declaration, SPV message or request, dosar), each item with its page — see [related records](/api-reference/related/overview) |
| `search` | Search invoices, proforma invoices, clients, suppliers and products in one call, by words in any order and tax id. See [global search](/api-reference/search/overview) |
| `clients_insights` / `suppliers_insights` / `invoices_insights` / `reports_expenses` | Summaries over the last 12 months: how a client pays, what a supplier sells and what rose, how one invoice compares with the usual, and where the month's money went. See [insights](/api-reference/insights/overview) |
| `reports_vs_normal` | Each supplier or client this month against its normal month, the new partners and the regular ones with nothing this month. See [month against normal](/api-reference/insights/vs-normal) |
| `dosare_annual_return` / `dosare_d212_prefill` / `dosare_d212_create` | The yearly Declarația unică dosar (25 May), the D212 prefilled from the rental contracts, the draft in the dosar |
| `dosare_document` | Termination agreement or sworn statement prefilled from a rental dosar, then PDF |

### Local agent (4 tools)

Available when the MCP server runs on the same computer as the [Storno Agent](/agent) (stdio transport). The PIN is passed per call or through `STORNO_AGENT_PIN`; nothing is signed or sent without it.

| Tool | Description |
|------|-------------|
| `agent_status` / `agent_certificates` | Agent health, certificates on the token or in the cloud (`kind`: token / cloud / software) |
| `agent_sign_pdf` | Sign one PDF or whole directories with the qualified certificate (PAdES, optional visible footer box); see [mass signing](/agent#signing-pdfs) |
| `agent_submit_declaration_pdf` | Sign a DUKIntegrator PDF and upload it to the e-guvernare portal; returns the ANAF index |

### Legal documents (2 tools)

| Tool | Description |
|------|-------------|
| `document_types` | Standard documents Storno can generate and their required fields |
| `document_generate` | Rental termination agreement (convenție de încetare) or the landlord's sworn statement for C168, as PDF; public, nothing stored |

### Webhooks (10 tools)

| Tool | Description |
|------|-------------|
| `webhooks_list` | List event subscribers |
| `webhooks_get` | Webhook details |
| `webhooks_create` | Register endpoint with event types |
| `webhooks_update` | Modify URL, events, active status |
| `webhooks_delete` | Remove webhook |
| `webhooks_test` | Send test payload |
| `webhooks_logs` | Recent delivery history |
| `webhooks_regenerate_secret` | Rotate signing secret |
| `webhooks_retry` | Retry failed deliveries |
| `webhooks_clear_logs` | Clear old delivery logs |

### Other Tools

| Category | Tools | Description |
|----------|-------|-------------|
| Clients | 2 | List and get client details |
| Products | 2 | Product catalog management |
| Payments | 3 | Record and manage payments |
| Receipts | — | Receipt (bon fiscal) management |
| Credit Notes | — | Credit note operations |
| Suppliers | 4 | Supplier catalog |
| Bank Accounts | 4 | Bank account configuration |
| Document Series | 4 | Invoice number series |
| VAT Rates | 4 | VAT rate management |
| Email Templates | 4 | Email template customization |
| Exchange Rates | 2 | BNR currency conversion |
| API Keys | 5 | API key management with scopes |
| Members | 3 | Team management |
| Invitations | 4 | User invitations |
| Notifications | 4 | Notification preferences |
| Reports | 1 | VAT summary reports |
| Exports | 1 | Data export (CSV/Excel/JSON) |
| Dashboard | 1 | Revenue and invoice statistics |
| Admin | 3 | System administration |
| Licensing | 4 | License key management |

### Admin: document email

These need a super admin account.

| Tool | Description |
|------|-------------|
| `admin_email_suppressions` | List the addresses that get no more document emails |
| `admin_email_suppression_add` | Block an address |
| `admin_email_suppression_remove` | Unblock an address |
| `admin_organization_update` | `emailDailyLimit` sets the daily cap (`null` for the plan default), `emailSendingPaused` pauses or resumes document emails |

## Multi-Company Support

All company-scoped tools support three ways to set the company context:

1. **Environment variable** — Set `STORNO_COMPANY_ID` at startup
2. **Runtime selection** — Call `companies_select` with a company UUID
3. **Per-request override** — Pass `companyId` as a parameter to any tool

## Example Workflows

### Create and email an invoice

```
You: "Create an invoice for Acme SRL, 10 hours of web development at 100 RON/hour, due in 30 days"

The AI will:
1. Call clients_list to find Acme SRL
2. Call invoices_create with the line items and due date
3. Call invoices_issue to finalize
4. Call invoices_email to send it
```

### Check ANAF sync status

```
You: "What's our ANAF sync status?"

The AI will:
1. Call anaf_status to check token validity
2. Call anaf_sync_status to see last sync time and counts
```

### Switch company context

```
You: "Switch to ABC Company"

The AI will:
1. Call companies_list to find the company
2. Call companies_select to set it as active
```

### Generate a monthly report

```
You: "Show me a VAT summary for January 2026"

The AI will:
1. Call reports_vat with the date range
2. Present the summary with totals by VAT rate
```
