---
title: Storno Agent
description: The local agent that lets Storno talk to ANAF SPV with your qualified digital certificate (USB token) for declarations and the SPV inbox
---

# Storno Agent

ANAF's SPV web service (declarations, receipts, the SPV inbox with somații, decizii, notificări) accepts only your **qualified digital certificate** over mutual TLS. The OAuth token that powers e-Factura is not accepted there. Your certificate lives on a USB token whose private key cannot be exported, so the call has to be made from the computer the token is plugged into.

The Storno Agent is a small program that runs on your computer, listens only on `127.0.0.1` (published as `https://agent.storno.ro:17394`, a name that resolves to your own machine), and proxies exactly those ANAF requests using the certificate on your token. Your PIN is entered in the Storno web app and never leaves your machine.

What goes through the agent:

- submitting tax declarations (D300, D390, D394, D100, D112 …) and fetching their receipts
- the **SPV inbox archive**: every message ANAF puts in your Spațiul Privat Virtual, archived and classified, with push notifications for somații and other critical documents

Everything else in Storno (e-Factura, invoices, sync) works without the agent.

## Install

Download from [get.storno.ro/agent](https://get.storno.ro/agent) and pick your platform:

| Platform | Package | Notes |
|---|---|---|
| macOS Apple Silicon | `storno-agent-macos-arm64.zip` (Storno Agent.app) | Move the app to `~/.storno-agent/` or Applications and open it once. The app is not notarized, so macOS blocks the first launch: right-click the app, choose **Open**, or go to **System Settings → Privacy & Security** and press **Open Anyway**. See [macOS says the app is damaged](#macos-says-the-app-is-damaged) if you get that message instead. |
| macOS Intel | `storno-agent-macos-x64.zip` | same |
| Windows | `storno-agent-win-x64.exe` | Uses the Windows certificate store; the token's own middleware must be installed |
| Linux | `storno-agent-linux-x64` | Uses PKCS#11 (`pkcs11-tool`, `curl` with the `pkcs11` engine, `openssl`) |

The web app can also start the agent for you through the `storno-agent://` link once it is installed. Updates are offered from inside the agent (`/health` reports the latest release); the agent's own TLS certificate for `agent.storno.ro` renews itself from `get.storno.ro`, no reinstall needed when it expires.

## Certificates and tokens

Run this in a terminal to see what the agent can use:

```bash
storno-agent certificates      # from the .app: ~/.storno-agent/Storno\ Agent.app/Contents/MacOS/storno-agent certificates
```

It lists every usable identity with subject, issuer and expiry, and on macOS/Linux also prints the detected PKCS#11 module and anything still missing.

### Windows

Install the middleware that came with your token (SafeNet Authentication Client, Feitian, certSIGN, Longmai). The certificate then appears in the Windows certificate store and the agent uses it directly; the PIN prompt is handled by the middleware or by Storno.

### Cloud certificates on Windows (Trans Sped EasySign, certSIGN cloud, DigiSign cloud) — agent 1.8.0+

A qualified certificate kept by the provider ("in cloud", "virtual token") works through the vendor's Windows driver: install it (for Trans Sped, the EasySign application), sign in once, and the certificate appears in the Windows certificate store with the vendor's key storage provider. The agent recognises the provider and lists the certificate as `kind: cloud`; the web app shows a **Cloud** badge and hides the PIN field.

What changes compared to a USB token:

- **No PIN.** Nothing is stored by Storno or by the agent. Each signature or ANAF login is approved in the vendor's app (a phone confirmation, an OTP or the driver's own dialog), so the agent has to run in your desktop session and the request waits up to three minutes for your approval.
- **No automatic monitoring.** Unattended SPV sync needs a certificate the agent can use on its own; the web app refuses to enable monitoring with a cloud certificate. The web app and the MCP tools work normally.
- **Detection.** `storno-agent certificates` prints `Kind: cloud` and the provider name. If the vendor's provider is not recognised (the certificate shows `Kind: token` and every request asks for a PIN), add the thumbprint or a fragment of the provider name to `~/.storno-agent/config.json`:

```json
{ "cloudCertificateIds": ["3F2B…"], "cloudCertificateProviders": ["easysign"] }
```

Cloud certificates are Windows-only: the vendors ship no macOS or Linux driver, and the agent cannot use them there.

Certificates whose key is held by Windows itself (an imported `.pfx`, a TPM key) are listed as `kind: software` and also take no PIN; ANAF accepts only qualified certificates, so this mostly matters for testing.

### macOS with a Keychain-aware token

Tokens whose vendor ships a CryptoTokenKit driver (most SafeNet/Thales eTokens) appear in Keychain Access after installing the middleware, and the agent uses them through the system `security` tools. No further setup.

### macOS with a PKCS#11-only token (Longmai mToken CryptoID — Trans Sped, CertDigital)

Some middleware installs only a PKCS#11 library and no Keychain driver, so Safari, Chrome and the system tools never see the certificate. The agent handles these through OpenSSL's PKCS#11 engine. You need:

1. **The right vendor library.** For the Longmai mToken CryptoID standard token (the blue Trans Sped / CertDigital stick, USB id `4C4D:F703`) use the Trans Sped **"macOS Sonoma"** kit (`CryptoIDE_UserTools_Mac_v2.2.23.1017`): its `libcryptoide_pkcs11.dylib` is universal (Apple Silicon + Intel) and works. Copy that file to `~/.storno-agent/lib/libcryptoide_pkcs11.dylib`, or install the kit's app. Avoid the older CertDigital kit (`/opt/CryptoIDE`, Intel-only and buggy) and the FIPS kits (they only see the FIPS model of the token).
2. **Homebrew tools of the same CPU architecture as the library:**
   ```bash
   brew install curl libp11 opensc
   ```
   If your library is Intel-only on an Apple Silicon Mac, `storno-agent certificates` says so and points to `scripts/build-pkcs11-toolchain.sh`, which builds a matching toolchain in `~/.storno-agent/` without administrator rights.
3. Run `storno-agent certificates` again: it must show your certificate with issuer and expiry. Then pick it in Storno under **Company → ANAF → Agent**.

The same library also makes the token usable in Firefox (Settings → Privacy & Security → Security Devices → Load) for logging into anaf.ro. Safari and Chrome cannot use PKCS#11-only tokens.

### Linux

Install the vendor's PKCS#11 `.so`, plus `opensc`, `curl` and `libp11` from your distribution. The agent auto-detects common module paths; otherwise:

```bash
storno-agent config --pkcs11-module /usr/lib/libeTPkcs11.so
```

A small always-on Linux box with the token plugged in is the practical way for an office or accounting firm to keep the SPV inbox synced without a laptop being open.

## Using it

- **Declarations**: open a declaration in Storno and submit it; the app asks for the certificate and PIN the first time, then reuses the session.
- **SPV inbox**: **Documente SPV → Sincronizează cu ANAF**. The agent lists the last 60 days of messages, Storno archives and classifies them, the agent fetches each PDF. Somații, inactivation/VAT-cancellation decisions and risk reports trigger an immediate push + email; other decisions and notices a push; the rest are summarised. PDFs are kept for the company's retention period (default 5 years) and can be downloaded from the page at any time.

Never test a PIN by guessing: tokens lock after a few wrong attempts and need the PUK from the vendor application.

### Remembering the PIN (agent 1.7.8+)

Under **Company → ANAF → Agent**, enter the PIN and press **Salvează preferința**. The agent checks the PIN on the token once (a typo is never stored) and keeps it in the operating system's secure store: macOS Keychain, Windows DPAPI or Linux libsecret (a `0600` file when none exists). From then on the web app, the MCP tools and the automatic monitoring leave the PIN out of their requests and the agent fills it in itself; the PIN never leaves the computer and is never sent to Storno. The badge *PIN reținut în …* shows that it is stored; **Uită PIN-ul** deletes it. Older agents keep the PIN only for the browser session.

## Signing PDFs

Since agent 1.7.6 the agent also signs ordinary PDF files with the qualified certificate: contracts, offers, sworn statements, declarations produced by DUKIntegrator, anything a partner or an authority wants signed electronically. Nothing leaves your computer: the file is hashed locally, the token signs the hash, the signature is embedded in a copy of the PDF.

What you get is a PAdES signature (`adbe.pkcs7.detached`, SHA-256) with the qualified certificate embedded. It verifies in Adobe Reader, `pdfsig`, the ANAF portal and any eIDAS validator. There is no timestamp and one signature per run: sign a signed file again to add a second signature (a co-signer, for instance).

### From an AI assistant (MCP)

With the `storno-cli` MCP server running on the same computer as the agent (Claude Desktop, Claude Code, Cursor and so on with the stdio transport) the assistant has the tools `agent_certificates` and `agent_sign_pdf`. A typical request:

> Sign every PDF in ~/Contracte/2026-09 with my certificate, put the signed copies in ~/Contracte/semnate and show the signature in the footer.

The assistant calls `agent_sign_pdf` with `files: ["~/Contracte/2026-09"]`, `outDir`, `visible: true` and your certificate id, and reports one line per file. Pass the PIN in the message, set `STORNO_AGENT_PIN` in the MCP server's environment, or remember the PIN once in the web app (agent 1.7.8+, see above) so it never appears in the chat; without one of these nothing is signed.

### Mass signing rules

- `files` accepts files and directories in any mix. A directory means every `*.pdf` in it; existing `*.signed.pdf` copies are skipped, so a re-run only signs what is new.
- Every file gets its own `<name>.signed.pdf`, next to the original or in `outDir`. Originals are never modified.
- Files are signed sequentially on the token, roughly two seconds each on a USB token.
- A rejected PIN stops the batch at once (`aborted: true`, `pinError: true`) so a loop can never lock the token. Any other per-file error (encrypted or corrupt PDF, an unreadable file) is reported for that file and the batch continues.
- `visible: true` draws a small box in the footer of the last page: "Semnat digital de <name> (<organisation>)", the date and the issuer. `signerName` overrides the name. Without it the signature is invisible but still present in the document's signature panel.

### HTTP contract

Any local program can use the same endpoint; only loopback connections are accepted and the header `X-Storno-Agent: 1` is required.

```
POST https://agent.storno.ro:17394/sign
Content-Type: application/json
X-Storno-Agent: 1

{
  "certificateId": "<id from GET /certificates>",
  "pin": "<token PIN>",
  "items": [
    { "name": "contract-01.pdf", "pdf": "<base64>" },
    { "name": "contract-02.pdf", "pdf": "<base64>" }
  ],
  "visible": true,
  "signerName": "Popescu Ion"
}
```

```json
{
  "results": [
    { "index": 0, "name": "contract-01.pdf", "pdf": "<base64 of the signed file>", "bytes": 168210 },
    { "index": 1, "name": "contract-02.pdf", "error": "PDF is encrypted" }
  ]
}
```

A single document can be sent as `"pdf": "<base64>"` instead of `items`; the answer is then the single result object. `visible` may also be an object `{ "page": "first" | "last", "lines": ["…", "…"] }` (up to four lines) to fully control the box. On a PIN failure the answer carries `aborted: true`, `pinError: true` and a `reason`, with the files signed so far in `results`.

Verify a signed file with `pdfsig contract-01.signed.pdf` (poppler) or by opening it in Adobe Reader; the certificate chain is the one issued by your provider (Trans Sped, certSIGN, DigiSign, CertDigital), so Reader may ask you to trust the root once.

## Signing from the phone or another computer (agent 1.11.0+)

With the token plugged into your computer and the agent running, you can sign PDF documents from the Storno mobile app or from a browser on another computer. The document is signed on your computer, by your certificate. Available on paid plans.

Switch it on at the computer that holds the token: open Storno in the browser there, Settings, "Semnare de la distanță", and switch it on. It cannot be switched on from the phone or from another computer.

How a signature goes:

1. On the phone, choose the PDF files and type the token PIN.
2. The first time, the phone shows a short code. Compare it with the code under **Settings → Connections → Remote signing** at your computer and confirm. From then on the phone remembers your computer's key and warns you if it changes.
3. The app seals the PIN for your computer's key. Storno's servers relay the sealed message and cannot read it.
4. The agent takes the request, checks that the files, the certificate and the signature position are the ones you confirmed, signs them and sends the signed copies back.
5. The phone shows the signed documents, ready to download or share.

Limits to know:

- The PIN is asked for every request. A PIN remembered on the computer is never used for a remote request.
- A request is valid for 3 minutes and is used once.
- A wrong PIN counts against the token, as it does at the computer. One failed attempt ends the request. After two in a row with the same certificate the agent blocks remote signing, so a third try cannot lock your token. Unlock it from the same page, at the computer. Switching the feature off and on does not lift the block.
- The computer must be on, awake and online, with the token plugged in. The app shows whether it is. The agent does not keep the computer awake. A request sent while it sleeps is not signed; from 1.11.1 the agent reconnects within about 10 seconds of waking, so wake the computer first and send the request once the app shows it connected.
- Up to 10 PDF files per request, 15 MB each and 20 MB together.
- Only tokens whose PIN the agent can enforce are offered. On macOS that means tokens used through their PKCS#11 driver; certificates in the Keychain, cloud certificates and software certificates are not offered.

Switching off from that page deletes the keys from the computer and disconnects it from the account. You can also disconnect a computer from any device. Every request is recorded in the organization's audit log. The endpoints are described in [remote signing](/api-reference/remote-signing/overview).

## Automatic monitoring (unattended SPV sync)

Since agent 1.7.0 the agent can check the SPV inbox on its own, without the web app being open. Enable it under **Company → ANAF → Monitorizare SPV automată** after selecting the certificate and entering (or remembering) the PIN:

1. Storno creates a dedicated API key limited to the `declaration.view` and `declaration.submit` scopes.
2. The browser hands the key, the PIN and the certificate id to the agent on `127.0.0.1`.
3. The agent keeps the two secrets in the operating system's secure store (macOS Keychain, Windows DPAPI, Linux libsecret, or a `0600` file when none is available) and writes only the schedule to `~/.storno-agent/monitor.json`.
4. Every *N* hours (1 to 24, default 6) the agent lists the last 60 days of SPV messages with the certificate, sends them to Storno, and fetches the PDFs Storno does not have yet. New somații and decisions trigger the usual push/email notifications.

The computer must be on and the token plugged in. Right after the computer wakes from sleep the USB token is re-enumerated and the middleware may not expose the certificate for a while (curl reports `pkcs11 engine::object not found`); since 1.7.8 a run that resumes after sleep waits a minute first and retries such errors three times before counting a failure. From 1.11.1 a sync that came due while the computer slept starts about a minute after it wakes, not at the next quarter of an hour. ANAF also resets or stalls a connection now and then (curl reports `Recv failure: Connection reset by peer` or a timeout); since 1.8.2 such network errors, towards ANAF or towards api.storno.ro, are retried after 5, 15 and 45 seconds inside the same run. After consecutive failures the interval backs off (up to 24 h) and the last error is shown on the ANAF page. **Sincronizează acum** runs a cycle immediately, **Dezactivează** removes the entry, deletes the secrets and revokes the API key.

From agent 1.9.0 (rolling out after 2026-12-12; check `storno-agent --version`) the same monitoring also files declarations that Storno has queued (from the API or the MCP tools, or re-queued after an ANAF server error). On every 15-minute check, before the inbox sync, the agent takes each due declaration, signs it with the enrolled certificate and PIN, uploads it to the ANAF declarations portal and reports ANAF's answer back to Storno. Storno decides whether a failure is retried. A PIN the token refuses stops the queue for that company until the PIN is changed, so the token is not locked. Cloud certificates that ask for approval on each signature are skipped.

For an office, put the token in a small always-on machine (a Linux box works, see the Linux section) and enable monitoring there for every company the certificate is enrolled for.

Agent endpoints used by the web app: `GET /monitor` (status), `POST /monitor` (enroll), `POST /monitor/{companyId}/run`, `DELETE /monitor/{companyId}`; for the remembered PIN `GET /pin/{certificateId}` (`{stored, store}`), `POST /pin` (`{certificateId, pin}`, checked on the token first) and `DELETE /pin/{certificateId}`. `GET /certificates` reports `pinStored` per certificate and the `secretStore` name. They accept only requests from `app.storno.ro` carrying the `X-Storno-Agent: 1` header.

## Security

- Binds to `127.0.0.1` only; CORS restricted to `app.storno.ro`.
- Only `webserviced.anaf.ro` and `epatrim.anaf.ro` can be reached through it.
- The PIN is kept in memory for the current session only and is redacted from logs. With automatic monitoring enabled it is stored in the OS secure store (Keychain / DPAPI / libsecret) together with the scoped API key; disabling monitoring deletes both.
- Cloud and software certificates (Windows) are the only ones used without a PIN, and only because they have none: the vendor's driver asks for approval on every operation. Any certificate the agent cannot classify is treated as a token and stays behind the PIN gate.
- The bundled `agent.storno.ro` certificate serves loopback traffic exclusively.
- Remote signing is off until switched on at the computer. The agent opens no port for it: it asks the Storno server for requests. It signs only with a PIN sealed for its own key, only the documents whose hashes are inside the sealed message, and locks itself after two wrong PINs.

### macOS says the app is damaged

"Storno Agent is damaged and can't be opened" is Gatekeeper, not a broken download. It appears when a quarantined app bundle has no signature seal. Either update to the latest release (bundles are sealed from agent 1.7.7) or clear the quarantine flag on the copy you already have:

```bash
xattr -dr com.apple.quarantine ~/Downloads/"Storno Agent.app"
```

Then open the app normally. An unsigned but sealed bundle shows the regular "Apple could not verify" dialog instead; allow it once under **System Settings → Privacy & Security → Open Anyway**.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Browser says the agent certificate expired | old agent, before self-renewal | update the agent; since 1.6.0 it refreshes the certificate itself |
| `No certificates found` | middleware missing, wrong library, token not plugged in | see the platform section above, then `storno-agent certificates` |
| Certificate listed but ANAF answers "Pagina logout" / login page | PIN not accepted, or the certificate has no SPV rights on that CUI | check the PIN in the vendor app; verify the CUI is enrolled for this certificate in SPV |
| "Update failed: EROFS: read-only file system … /AppTranslocation/…" (macOS) | the app was started from a quarantined download, so macOS ran a temporary read-only copy | agent 1.8.1 updates the original bundle and clears the quarantine flag by itself; on older agents move "Storno Agent.app" to Applications and start it from there, then update |
| Cloud certificate asks for a PIN in Storno | the vendor's key provider was not recognised | add the thumbprint to `cloudCertificateIds` in `~/.storno-agent/config.json` (see *Cloud certificates on Windows*) |
| Cloud certificate: request fails after ~3 minutes | the approval in the vendor app was not given in time | approve the prompt on the phone / in the vendor app, then repeat the operation |
| "Storno Agent nu rulează" | the web app cannot reach `127.0.0.1:17394` | start the Storno Agent app (menu bar / tray icon); reinstall from get.storno.ro/agent if it is missing |
| "Storno Agent is damaged and can't be opened. You should move it to the Bin." | Gatekeeper refuses a quarantined download whose bundle is not sealed (releases before agent 1.7.7) or whose zip was re-packed | remove the quarantine flag and open the app again: `xattr -dr com.apple.quarantine "/path/to/Storno Agent.app"`; or update to the latest zip, where the bundle is sealed and macOS shows the normal **Open Anyway** flow |
| "Tokenul USB nu este conectat" | the PKCS#11 module or the Windows/Keychain store lists no certificate | plug in the token, check its driver or middleware, then retry |
| "PIN greșit" / "Tokenul este blocat" | the token rejected the PIN, or too many wrong attempts | check the PIN in the vendor app; unlock with the PUK when locked |
| "ANAF nu răspunde" | ANAF's servers timed out or returned an error | wait a few minutes and retry; ANAF has nightly maintenance windows |
| "Conexiunea cu Storno s-a întrerupt" | the request never reached api.storno.ro (offline, or a deployment restarting the API) | retry after a few seconds |
| `SSL engine cannot load client cert` | PKCS#11 library or toolchain architecture mismatch | `storno-agent certificates` shows the module architecture and what is missing |
| The PDF of a document is "pending" | the agent has not fetched it yet | run **Sincronizează cu ANAF** again; pending files are retried every sync |
| `curl exited with code 56: Recv failure: Connection reset by peer` / `code 28: Operation timed out` | ANAF dropped the connection; it happens for minutes at a time | nothing to fix on the computer; since 1.8.2 the run retries by itself, otherwise run **Sincronizează acum** later |
| Need to see what the agent did | the app is started with no terminal, so its output is not visible | since 1.8.2 every line is also written to `~/.storno-agent/agent.log` (`%USERPROFILE%\.storno-agent\agent.log` on Windows), rotated at 5 MB with one older copy kept; the PIN never appears in it |

API reference: [agent endpoints for declarations](/api-reference/declarations/agent), [SPV inbox sync](/api-reference/spv/sync).
