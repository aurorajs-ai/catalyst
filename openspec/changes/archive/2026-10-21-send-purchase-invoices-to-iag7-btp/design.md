## Context

See proposal.md (Why) for the motivation and doc-13 (`.backlog/docs/iag7/Contrato_App_BTP_Envio_Facturas_IAG7.md`) for the measured contract. The code this design builds on, as it stands:

- **Lifecycle.** `business-partner-portal-purchase-invoice-header-state-machine.registration.ts` declares `READY_TO_SEND` (category `READY_TO_SEND`), `SENT_TO_SAP` (`SENT`), `SEND_ERROR` (`ERROR`) and `ARCHIVED` as minimum states, and seeds `READY_TO_SEND → SENT_TO_SAP` (automatic), `READY_TO_SEND → SEND_ERROR` (automatic), `SEND_ERROR → READY_TO_SEND` (manual and automatic) and `SENT_TO_SAP → ARCHIVED` (automatic). The seed runs only when the machine does not exist.
- **Moves.** `…-state-mover.service.ts` (`main`, `moveTo`) runs the state-machine port and the `stateId` write in one transaction, accepts an `inTransaction` callback that commits with the move, and calls `…-state-entered.service.ts` after commit. It takes no row lock and reads `fromStateId` before the transaction. Every path that enters a state (pipeline, hold releaser, rules evaluation, transition handler) reaches `state-entered` (the rules evaluation calls it directly after its own transaction).
- **Precedent job.** `shared/extraction-step-two/`: an abstract-class port bound in `@config/business-partner-portal`, an empty adapter, a producer enqueued from `state-entered` with `jobId = ${invoiceId}-${Date.now()}`, a worker that early-returns when the state moved, `onWorkerFailed` on exhausted attempts, `UnrecoverableError`, and a failed enqueue that moves the invoice to a visible error state. Queue options in `@config/bullmq/business-partner-portal-queue.module.ts` read `BPP_<QUEUE>_MAX_ATTEMPTS` / `_BACKOFF_MS`; `@app/queue-manager/queue-registry.providers.ts` re-declares the queue for Bull Board.
- **Already present.** `purchase-invoice-header.externalId` (varchar 64, indexed); the notice type `SAP_SEND_ERROR` with its i18n, emitted by nobody; `BusinessPartnerPortalNoticeNotificationService.notify`; the edition lock on categories `SENT` and `ARCHIVED`; `WITHHOLDING_CATEGORIES` in `shared/purchase-invoice-tax-validation/…-tax-rules.function.ts`; the purchase-tax reader port (`BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER`) by legal-entity country; the custom-field value store (`readByKey(entityType, id)`) for line custom values.
- **Constraints.** HR-BRIDGES-003 (active, blocking) and `backend/.oxlintrc.json`: a file under `application/`, `infrastructure/` or `domain/` of `@app/<bc>` imports nothing from another `@app/<other-bc>`, and a cross-BC adapter lives under `@bridges/`, never under `@app/<supplier>/…/infrastructure/` (case 3). The skill `catalyst-provider-composition` states the same for a sibling top-level `@app/<bc>-<provider>/` directory.

## Goals / Non-Goals

**Goals:**

- The product runs the whole send flow with the empty adapter; IAG7 swaps one binding to reach BTP.
- The `iag7` code knows the BTP contract and nothing of the portal's persistence; the portal knows nothing of BTP.
- No double send for one entry into a ready state, without a new locking mechanism.

**Non-Goals:**

- Archiving (T-168), the `locator` field definition (T-169), packaging and the IAG7 binding (T-170), the PDF download endpoint (T-280).
- A query of the invoice status inside BTP (doc-13: no requirement asks for it).
- A periodic sweep of `SEND_ERROR`, a frontend change, a migration.

## Decisions

### D1 — Where each piece lives (HR-BRIDGES-003)

| Piece | Path | Why there |
| --- | --- | --- |
| Port (interface, token, snapshot DTO, acknowledgement, failure class) | `@bridges/business-partner-portal/purchase-invoice-sending/ports/` | The consumer's outward face (HR-BRIDGES-003 case 1). The `iag7` adapter must import it, and it cannot import `@app/business-partner-portal/**` (oxlint; case 4). This is why the port is NOT an abstract class in `@app/business-partner-portal/shared/` like step 2: the step 2 adapter is intra-BC (`@app/business-partner-portal/anthropic/`), this one is not. |
| Empty adapter | `@app/business-partner-portal/shared/purchase-invoice-sending/` | The portal's own implementation of its own port: intra-BC. |
| BTP adapter class | `@bridges/iag7/purchase-invoice-sending/adapters/iag7-purchase-invoice-sender.adapter.ts` | Case 2: the implementation of another BC's port is the supplier's outward face. It does the anti-corruption mapping (snapshot → `InvoiceDTO`) and translates `iag7` client errors into the port's failure. |
| BTP client, configuration, `InvoiceDTO`/`StandardResponse` types, `IAG7_LOCATOR_CUSTOM_FIELD_KEY` | `@app/iag7/btp/` (own barrel, `infrastructure/`, `shared/functions/`, `shared/types/`) | `iag7` internals: they speak only BTP and import nothing of the portal. |
| Binding | `@config/business-partner-portal/business-partner-portal.providers.ts` | The per-project choice (provider-composition pattern). The product binds the empty adapter. `@bridges/iag7/purchase-invoice-sending/adapters/` exports a ready binding array (`iag7BtpPurchaseInvoiceSenderBindings`; `@app/iag7` cannot import the bridge adapter) (client, adapter, `{ provide: TOKEN, useExisting: adapter }`) that an installation spreads instead. `BridgesModule` is not touched, so the shared base never imports the installation-only `iag7`. |

**Relation to the agreed split.** doc-13 ("División entre producto y `@app/iag7`") and AC #2 place the BTP adapter "in `@app/iag7`". The `iag7` bounded context is `@app/iag7` plus `@bridges/iag7` ("together they ARE the BC"), so the BTP adapter still belongs to `iag7` and T-170 copies both directories. Placing the adapter class itself under `@app/iag7/…/infrastructure/` would be HR-BRIDGES-003 case 3 (blocking) and fails `pnpm back:lint`.

**Alternatives considered.** (a) Abstract class in `@app/business-partner-portal/shared/` + adapter in `@app/iag7/infrastructure/`: rejected, oxlint error and case 3. (b) The same with the adapter in a non-layer folder of `@app/iag7` so the linter does not see it: rejected, it games the declared limit of HR-BRIDGES-003. (c) Adapter under `@app/business-partner-portal/iag7/` like `anthropic/`: compliant, but it would ship IAG7-only code inside the product BC and its package; doc-13 keeps it out of the mirror.

**Architectural Artifact Gate.** The new `iag7` bounded context and the "send purchase invoice" port with its empty adapter were agreed in T-158 and recorded in doc-13 (section "División entre producto y `@app/iag7`"), which the owner approved. The `@bridges/iag7/` directory is the part of that BC HR-BRIDGES-003 requires; the owner approved it on 2026-10-20 (doc-13 names only `@app/iag7`). No `blueprint/iag7/`, no `@api/iag7` module and no YAML are created: `iag7` has no aggregate.

### D2 — The port receives a neutral, fully loaded snapshot

The portal builds `BusinessPartnerPortalPurchaseInvoiceSendPayload` (consumer-shaped read DTO) on every attempt: header fields the contract needs (`id`, `supplierInvoiceNumber`, `originalSupplierInvoiceNumber`, `invoiceDate` as `YYYY-MM-DD`, `totalAmount`, `supplierTin`, `supplierLegalName`, `legalEntityLegalName`, `legalEntityTin`), `supplier.externalId` (business partner of `businessPartnerId`), `legalEntity.{ externalId, addressLine1, city }`, `positions[]` with `{ quantity, description, positionTotal, customValues: Record<code, unknown>, taxes[]: { percentage, amount, isWithholding } }`, and `taxBreakdowns[]` with `{ percentage, base, amount, isWithholding }`. Decimals travel as numbers.

`isWithholding` is resolved by the portal, because it needs the fiscal catalog (purchase-tax reader by the legal entity's country, as tax validation does): a row whose `taxId` is a catalog tax of category in `WITHHOLDING_CATEGORIES` is a withholding; a row with no catalog tax is a withholding exactly when its stored amount has the sign opposite to its base (line net amount, or breakdown base), mirroring BR-BPP-PURCHASE-INVOICE-HEADER-019's candidate filter; otherwise it is not. Missing `supplierInvoiceNumber` or `invoiceDate` makes the builder throw an unrecoverable failure: without them the BTP key cannot be formed.

Alternative: pass only the invoice id and let the adapter read. Rejected: the adapter would need ports into the portal's persistence, which is the coupling D1 avoids.

### D3 — Failure contract of the port

The port declares one failure class, `BusinessPartnerPortalPurchaseInvoiceSendError`, with `kind` (`TRANSPORT` | `REJECTED`), `isRetryable` (true only for `TRANSPORT`), an optional `httpStatus` and `messages` (`{ messageType, message }[]`). The worker turns a non-retryable failure into a BullMQ `UnrecoverableError`; the port itself knows nothing of BullMQ. BTP classification, inside the `iag7` adapter:

| Outcome | Kind |
| --- | --- |
| Network error, timeout (`AbortSignal.timeout`), token endpoint non-2xx, invoice endpoint 401, 5xx | `TRANSPORT` |
| 200 with any `messageType: E`; 200 without a non-empty `content[0]`; any other 4xx; unparseable 200 body | `REJECTED` |
| 200 with `content[0]` and `lstMessage` `null`, `[]` or only `S`/`I`/`W` | success; the non-error messages go to the trace |

### D4 — Queue, producer and worker

- Queue `BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE = 'business-partner-portal-purchase-invoice-send'` with completed/failed retention constants, registered in `BusinessPartnerPortalQueueModule` and in the queue-manager registry. Attempts and base delay from `BPP_PURCHASE_INVOICE_SEND_MAX_ATTEMPTS` (default 5) and `BPP_PURCHASE_INVOICE_SEND_BACKOFF_MS` (default 2000), exponential.
- Producer `enqueue(invoiceId)`, called by `state-entered` after commit. A failed enqueue writes `SEND_FAILED` (kind `ENQUEUE`) and moves the invoice to `SEND_ERROR`, never throws (mirror of the step 2 producer and of BR-BPP-PURCHASE-INVOICE-HEADER-028's visible failure).
- Worker `process(job)`: (1) read the stored state with its category; not `READY_TO_SEND` → log and return; (2) build the snapshot (D2); (3) call the port; (4) `stateMover.moveTo(invoiceId, SENT_TO_SAP, undefined, inTransaction)` where `inTransaction` writes `externalId` (id-scoped update) and the `SENT_TO_ERP` trace; (5) emit the event (D7). A non-retryable failure is rethrown as `UnrecoverableError`.
- `onWorkerFailed(job, error)`: only when exhausted or unrecoverable, and only if the invoice is still in a `READY_TO_SEND`-category state: `moveTo(invoiceId, SEND_ERROR, undefined, inTransaction)` writing the `SEND_FAILED` trace (kind, status, messages, error name and message, never headers). Write failures are logged, never thrown.
- A failure to persist after a confirmed call (database down) is a transport-like error: the retry calls BTP again and receives the same id (probe 02).

### D5 — Idempotency without a new lock (AC #9)

- **One live job per invoice.** `jobId = send-<invoiceId>` (BullMQ forbids `:`). Adding a job whose id exists is a no-op in BullMQ, so a repeated enqueue while a job is waiting, delayed or active is absorbed. Before adding, the producer removes a job with that id that is already completed or failed: it belongs to an earlier entry that ended (the invoice left the ready state), so a new entry is never swallowed while Bull Board keeps the latest finished job until then.
- **Stored-state guard.** Every attempt starts by checking the category (D4 step 1), so a job that runs again after `SENT_TO_SAP` or `SEND_ERROR` sends nothing.
- **Residual window.** A worker process that dies after the BTP call and before the commit leaves a stalled job that BullMQ re-runs: the call repeats and BTP answers with the same id (key `reference` + supplier + year). BullMQ renews the job lock while the worker is alive, so a live but slow call does not stall.
- **Rejected alternatives.** A job id per entry derived from the state-history row id: the transitioner port returns only the state snapshot, so the id is not available at enqueue time, and widening the `automation` port is a framework change. `pg_advisory_xact_lock` or `SELECT … FOR UPDATE` around the call: it holds a transaction (and a pool connection, of 10) across an HTTP call of seconds, and it does not add anything the single job id does not already give. A row lock in the mover would serialize moves, but the double-send risk sits before the move, so it does not close it.

### D6 — `state-entered` is the only trigger

`BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService.main` gains two branches, before the review-notice branch: entered `categoryCode === READY_TO_SEND` → `sendProducer.enqueue(invoice.id)`; entered `code === SEND_ERROR` with a legal entity → `notify({ noticeType: 'SAP_SEND_ERROR', invoice })`. The producer joins the existing `forwardRef` cycle (mover → state-entered → producer → mover) the same way the step 2 producer does, imported by leaf path. It keeps citing BR-BPP-PURCHASE-INVOICE-HEADER-031 and gains the citation of the new enqueue rule.

### D7 — The confirmed-send event

The worker injects `EventEmitter2` and, after `moveTo` resolves (the transaction committed), emits `businessPartnerPortal.purchaseInvoiceHeader.sentToErp` with a typed payload `BusinessPartnerPortalPurchaseInvoiceSentEvent = { invoiceId, legalEntityId, externalId }`, exported from the sending barrel for T-168. The name follows the BC's `businessPartnerPortal.<aggregate>.<pastTense>` convention (`…purchaseInvoiceHeader.duplicateForced`, `…transitioned`). It is not `@EmitEvent`, because the worker is not a handler and the payload is not a formatted handler result.

### D8 — Trace event types through the YAML

`SENT_TO_ERP` (detail `{ externalId, messages? }`) and `SEND_FAILED` (detail `{ kind: TRANSPORT | REJECTED | ENQUEUE, httpStatus?, messages?, error: { name, message } }`) are added to `purchase-invoice-trace.aurora.yaml` (`enumOptions` and the `eventType` description), then `catalyst generate back module --name=business-partner-portal/purchase-invoice-trace --force` after `pnpm cli:build`; each `.origin` is reconciled per file and per hunk (HR-CODEGEN-001), and the three BC-scope files the regen rewrites (`business-partner-portal.seed.ts`, navigation, icons) are reverted unless the change needs them. Enums are varchar validated in the application, so no migration. The frontend trace form is not regenerated (the step 2 change set the precedent).

### D9 — BTP configuration and transport

- `iag7ResolveBtpConfig()` (pure, `@app/iag7/btp/shared/functions/`) reads `IAG7_BTP_INVOICE_URL`, `IAG7_BTP_TOKEN_URL`, `IAG7_BTP_CLIENT_ID`, `IAG7_BTP_CLIENT_SECRET`; any missing or blank variable throws one error that names every missing variable and no value. The client calls it in its constructor, so a bound adapter fails boot (fail-closed, like `ANTHROPIC_API_KEY`); with the empty adapter the class is never constructed. Key-value is not used: these are deployment secrets, not runtime configuration.
- Token per call: `POST tokenUrl`, `Authorization: Basic base64(id:secret)`, `application/x-www-form-urlencoded` body `grant_type=client_credentials&response_type=token`, read `access_token`. Then `POST invoiceUrl` with `Authorization: Bearer`, `Content-Type: application/json`, body `[InvoiceDTO]`. Node `fetch` with `AbortSignal.timeout` (a constant per request); no SDK, so no SDK-isolation spec.
- Logs and error messages carry the URL host, the status and the kind; never the secret, the token, the `Authorization` header or the request body.

### D10 — Mapping rules live in the adapter

Everything that is a BTP convention is the adapter's: the array body, the midnight UTC instant (`${invoiceDate}T00:00:00.000Z`, string concatenation from the `date` column, no `Date` arithmetic), `S`/`H` from the sign of `positionTotal`, absolute values, `±|x|` per `isWithholding`, line `totalAmount = |positionTotal + Σ contribution|` with contribution `sign(positionTotal) × |amount|` (withholding: the opposite), empty strings for absent texts, `assignment` from `customValues[IAG7_LOCATOR_CUSTOM_FIELD_KEY]` (`'locator'`), `pax` empty, and the omitted fields. The portal snapshot stays BTP-agnostic.

### D11 — Empty adapter

Returns `{ externalId: uuid() }` without any I/O, so the product flow writes a real-looking acknowledgement, trace and event. It is the "envío simulado" of doc-13.

### D12 — Business rules

No active rule covers sending; the three new rules are declared in the proposal and crystallized by `/business-rules:promote` after archive. Code that implements them cites them with `@rule` once promoted; until then the touched `state-entered` service keeps its existing citations (BR-BPP-PURCHASE-INVOICE-HEADER-031, -028), the payload builder cites BR-BPP-PURCHASE-INVOICE-HEADER-020 and -019 (withholding and unmatched-row sign) and -006 (supplier data source).

### D13 — Test strategy

TDD per `superpowers:test-driven-development`, red → green, co-located Vitest specs:

- Portal: `pnpm --filter aurora-back test business-partner-portal` — payload builder (withholding flag by category, unmatched sign rule, missing key data), producer (deterministic job id, finished-job removal, enqueue failure path), worker (skip when not ready, confirmed send writes and emits, unrecoverable → `SEND_ERROR`, exhausted → `SEND_ERROR`, not exhausted → nothing, **idempotency: two runs and two enqueues call the port once**), `state-entered` (category trigger, `SEND_ERROR` notice), empty adapter, composition-point spec (send port bound to the empty adapter; importing `@config/business-partner-portal` does not load `@app/iag7`).
- `iag7`: `pnpm --filter aurora-back test iag7` — configuration (each missing variable named, no value in the message), client (token request shape, bearer call, classification table of D3 with a mocked `fetch`), adapter (the doc-13 probes 01, 04, 05, 06 as fixtures: basic, surcharge, withholding, credit note; consolidated supplier; empty locator; no `taxCode`).
- Each test must fail when the logic it covers breaks (no assertion on a mock's own return).
- DI proof: the `AppModule` compile probe (`backend/test/app.e2e-spec.ts`) is launched by the user, as the e2e suites are.

## Risks / Trade-offs

- [BTP answers 200 without validating; errors stay in BTP] → `SENT_TO_SAP` means "accepted by BTP", as doc-13 states; the BTP id in `externalId` lets IAG7 look it up there.
- [A forced duplicate overwrites the first invoice in BTP and both portal invoices share one `externalId`] → accepted by the owner; documented in the spec and in `CONTEXT.md`.
- [Withholding: BTP has no withholding field and the tax code it assigns to a negative entry is not measured] → sent as probe 05 did; the open point stays with the BTP developer (doc-13 "Pendiente").
- [A consolidated Spanish supplier with no `tin` keeps the TIN read from the document (BR-BPP-PURCHASE-INVOICE-HEADER-006 case 2)] → `supplierNumber` still identifies the supplier for BTP when its external id exists.
- [A client-configured ready state without automatic edges to `SENT_TO_SAP` and `SEND_ERROR`] → the final move is rejected; the call already happened but a repeat is idempotent in BTP. `CONTEXT.md` states that a ready state needs both edges.
- [A person moves the invoice through a client-added manual edge while its call is in flight] → the post-call move is rejected by the state machine and the job ends in error handling; rare, visible in the trace.
- [Invoices already in `READY_TO_SEND` when this deploys are not enqueued] → no production data exists yet; in a development database a manual move out and back enqueues.

## Migration Plan

No database migration. Deploy adds the queue; the product needs no new variable. An installation that adopts the BTP adapter (T-170) adds the four `IAG7_BTP_*` variables to its SOPS-encrypted `.env` and swaps the binding in its composition point. Rollback: revert the change; queued jobs of the removed queue are simply never processed.

## Open Questions

None. O1 (`@bridges/iag7/` for the adapter class, required by HR-BRIDGES-003 while doc-13 names only `@app/iag7`) was approved by the owner on 2026-10-20; T-159 AC #2 now reads "the iag7 BC (`@app/iag7` + `@bridges/iag7`)", and T-170 copies both directories.
