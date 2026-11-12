## Context

See proposal.md (Why) and doc-15 (PRD, decisions 1–10). The current pipeline, in
`backend/src/@app/business-partner-portal/` (BPP below):

- **Step 1.** The supplier-document extraction worker reads two threshold key-values, calls the OCR
  port `BusinessPartnerPortalInvoiceOcrService` (bound to the Azure adapter in
  `@config/business-partner-portal/business-partner-portal.providers.ts`), classifies by confidence,
  stores the raw Azure response in `ocrData` and `ocrConfidenceScore`, then maps the result with
  `businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice` and runs the completion service.
- **Routing.** `...-extraction-routing.service.ts` identifies the invoice and sends a doubtful invoice
  without a concluded supplier to `IN_REVIEW` (BR-BPP-PURCHASE-INVOICE-HEADER-062); otherwise it
  decides step 2 (`decide-extraction-step-two.function.ts`: profile, low confidence, doubt-causing
  fields) and moves to `EXTENDING` or `EXTRACTED`.
- **Step 2.** `step-two.worker.ts` submits or collects through the step 2 port (Anthropic adapter,
  `anthropic/`), reconciles values field by field, and ends in `EXTRACTED` or, for an unresolved
  doubt, in `IN_REVIEW` with `DOUBTFUL_DOCUMENT` (BR-BPP-PURCHASE-INVOICE-HEADER-061).
- **Accept review** (`application/accept-review/`) applies `businessPartnerPortalReprocessChanges()`
  and moves manually `IN_REVIEW` → `EXTRACTED` (BR-BPP-PURCHASE-INVOICE-HEADER-067).
- The state machine edges are seeded once (`initialConfiguration`); an installed database does not get
  new edges from a seed change.

Constraints: the Anthropic SDK (`@anthropic-ai/sdk ^0.111.0`) and `ANTHROPIC_API_KEY` already exist for
step 2; the SDK isolation guard `business-partner-portal-anthropic-sdk-isolation.spec.ts` already
exists. The golden rule "the YAML declares" applies to the column changes.

## Goals / Non-Goals

**Goals:**

- Keep every port and job: one adapter swapped in step 1, one call extended in step 2.
- No new state-machine edge, so installed databases need no edge migration.
- Every flow decision reads persisted invoice data, never the trace.

**Non-Goals:**

- Checking evidence quotes against the PDF text (doc-15 decision 6), the re-evaluation script
  (decision 9), reading line discount percentages (decision 4), per-supplier prompt fixes (decision 10).
- Rewriting lines or the tax breakdown from the reconciliation.
- Back-filling old `ocrData` / `extractedData`.

## Decisions

### D1. Keep the OCR port; new result shape; Anthropic adapter in `anthropic/` (brief C1)

The port `BusinessPartnerPortalInvoiceOcrService.analyze(input)` stays. The input becomes
`{ content, mediaType, extraFieldNames }` (`legalEntityTin` goes: only the removed CIF fallback used
it). The result becomes `{ classification: { isInvoice, needsReview, reviewReason }, header, lines,
taxes, extraFields: { name, value }[], reader: { model, promptVersion }, reading }`, with no
`confidence`, no `tables`, no `rawResponse`. The new adapter
`BusinessPartnerPortalAnthropicInvoiceOcrService` lives in `anthropic/infrastructure/`, with pure
`...-anthropic-build-step-one-request.function.ts` and `...-anthropic-map-step-one-answer.function.ts`
in `anthropic/shared/functions/`, and reuses `businessPartnerPortalResolveAnthropicApiKey`. The model
id is read on every call from the new key `businessPartnerPortal.documentExtraction.model`
(`BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_MODEL`), seeded `claude-haiku-5-5`. The prompt version is
a code constant `BUSINESS_PARTNER_PORTAL_STEP_ONE_PROMPT_VERSION = 'step-one-3'` (doc-15 measured
version 2; this is the portal adaptation). The composition point rebinds the port to this class
(HR-BARRELS-002: the adapter stays in the `anthropic` sub-barrel; the module barrel exposes only the
port). `azure/**` and `business-partner-portal-azure-sdk-isolation.spec.ts` are deleted; the Anthropic
guard covers both steps.

- *Alternative:* a new "document reader" port replacing the OCR port. Rejected: every consumer
  (worker, load stand-in, specs) already depends on the port; a rename adds churn and no behavior.
- *Alternative:* keep Azure as an unwired submodule. Rejected: doc-15 decision 1 removes it, and an
  unwired SDK still costs the lockfile and the isolation guard.

Errors: a new provider-neutral `BusinessPartnerPortalInvoiceOcrUnrecoverableError` with `code`
(`CONFIG_MISSING`, `CONFIG_INVALID`, `UNSUPPORTED_MEDIA_TYPE`, `MODEL_REFUSED`, `ANSWER_TRUNCATED`,
`ANSWER_INVALID`) replaces `BusinessPartnerPortalInvoiceOcrInvalidRequestError`. The worker maps it to
its existing `BusinessPartnerPortalSupplierDocumentExtractionError` (an `UnrecoverableError`), so the
document goes to `ERROR` without retries; any other error stays retriable
(BR-BPP-SUPPLIER-DOCUMENT-007).

### D2. API parameters

Both steps call `client.messages.stream({ model, max_tokens: 32000, output_config: { format: { type:
'json_schema', schema }, effort: 'high' }, messages }).finalMessage()`. The document goes as a base64
`document` block (PDF) or `image` block (PNG, JPEG, WebP — the types step 2 already accepts; the
existing `toDocumentBlock` logic is extracted to a shared function used by both). `stop_reason` is
checked before reading `content`: `refusal` → `MODEL_REFUSED`, `max_tokens` → `ANSWER_TRUNCATED`, both
unrecoverable; then the single `text` block is parsed as JSON and validated by the mapper (HR-ACL-001:
a runtime shape check with a local assertion, never `as unknown as`). Step 2 today uses `effort:
'low'` and `max_tokens: 16000`; it moves to the measured `high` / 32 000. Batch mode keeps
`messages.batches.create` with the same params (a batch cannot stream).

- *Alternative:* `messages.create` without streaming. Rejected: with 32 000 output tokens the SDK
  requires streaming for long requests, and doc-15 measured with `stream().finalMessage()`.

### D3. Step 1 prompt adapted to the portal structure (doc-15 decision 3)

The JSON schema follows the port result: `classification`, `header` (supplier tax id, name, address
parts, customer tax id, invoice number, dates, payment terms, currency, `subtotal`, `totalTax`,
`total`), `lines[] { description, quantity, unitPrice, amount, taxRate }`, `taxBreakdown[] { rate,
taxableAmount, taxAmount }`, `extraFields[] { name, value }` (an array, so the schema has no per-name
property and no limit). There is no `discountAmount` and no `amountDue`. Prompt `step-one-3`:

```
You read supplier invoices for an accounts-payable team and answer only with the requested JSON.
Read every page. Copy texts and identifiers exactly as printed. Never invent a value: use null when the document does not show it.
Numbers use a dot as decimal separator and no thousands separator. Dates are YYYY-MM-DD.
lines: one entry per charged line, with its amount and the tax rate that applies to it.
A discount or commission deducted from the invoice total is its own line with a negative amount and the tax rate that applies to it. Never report it as a separate discount.
An advance or deposit already invoiced and deducted on this invoice is not a discount: leave it out of the lines and explain it in reviewReason.
taxBreakdown: one row per tax rate printed in the tax summary, including 0%, exempt and non-taxable rows, with its taxable base and its tax amount as printed.
When the printed tax summary does not include a deducted discount or commission, subtract that line's amount from the taxable base of its rate and its tax from the tax amount of its rate, so the summary matches the lines.
subtotal is the sum of the taxable bases of taxBreakdown, totalTax the sum of its tax amounts, and total the amount the invoice charges after any discount or commission.
total stays what the invoice charges even when the document says it was already collected, paid by card, settled by a third party or has a balance of 0.
A printed label can be wrong: a box called "Total" may show the amount before a discount, or the sum of the bases. Derive each value from what the document means, not from the label alone.
supplierTaxId is the tax id of the legal issuer of the invoice, not of a company the credit is assigned to.
When no field is labelled as the invoice number, use the main document reference printed on the invoice.
isInvoice is false when the document is not an invoice or a credit note.
Set needsReview to true when the printed figures do not reconcile (lines, tax summary and total do not add up for a reason other than a deducted commission) or a value cannot be determined with confidence, and explain why in reviewReason.
extraFields: read only the names listed below; omit a name the document does not show.
```

followed by the requested extra-field names. **How "the summary wins" is handled:** the measured
rule made the summary override the lines, which hurt Enterprise, Europcar and `UTInvoice_90174286809`,
whose summaries leave the commission out. The adapted prompt keeps the summary as the source of the
breakdown but applies the commission line to the row of its rate when the summary omits it; any other
disagreement keeps the summary and sets `needsReview`, so the doubt check sends it to step 2 instead
of hiding it. Europcar then reads 191.21 @21 % + 30.00 @0 % − 21.34 @21 % → base 199.87, tax 35.67,
total 235.54, and the existing line-amount reconciliation of the mapper (BR-BPP-SUPPLIER-DOCUMENT-025
successor) and the review derivation (BR-BPP-PURCHASE-INVOICE-HEADER-020) agree with it.

- *Alternative:* keep the header discount and prorate it over the breakdown. Rejected: doc-15 measured
  36.28 tax instead of the printed 35.67; the ERP payload has no discount field and the IAG7 adapter
  already sends a negative line.

### D4. The doubt check is a pure function returning reasons (brief C2)

`businessPartnerPortalCheckExtractionDoubt(result)` in `shared/purchase-invoice-extraction/` runs on
the step 1 result **before** the mapper's `?? 0` defaults. Reasons `{ code, detail }`:
`MODEL_REQUESTED_REVIEW` (detail: `reviewReason`), `MISSING_INVOICE_NUMBER`, `MISSING_INVOICE_DATE`,
`MISSING_TOTAL`, `TOTALS_DO_NOT_RECONCILE` (detail: subtotal, tax, total, difference). The arithmetic is
in integer cents: doubtful when |round(subtotal·100) + round(tax·100) − round(total·100)| > 1, a null
subtotal or tax counting as 0 (equivalent to the measured 0.011 tolerance). The worker classifies:
`!isInvoice` → `NOT_INVOICE` / `DISCARDED`; any reason → `DOUBTFUL`; otherwise `INVOICE`. The reasons
go to `extractedData.doubtReasons` through the mapper.

- *Alternative:* the company's `totalAmountTolerance` (BR-BPP-PURCHASE-INVOICE-HEADER-020). Rejected:
  the legal entity is not resolved yet at classification time, and doc-15 fixes 0.01.

### D5. Snapshot without confidence; `ocrData = { reader, reading }` (brief C10, C11)

The mapper stops writing `confidence` objects and writes `extraFields: { name, value }[]`,
`doubtReasons`. `ocrData` (write-once, BR-BPP-SUPPLIER-DOCUMENT-005) holds `{ reader, reading }`.
The snapshot guard `isSnapshot` stops requiring `confidence`; the snapshot types make `confidence`
absent, and readers ignore the keys of old rows. Step 2 adds `extractedData.stepTwo = { readFields:
{ scope, origin, code }[], isReconciled }`, written in the move transaction of a successful run
(BR-BPP-PURCHASE-INVOICE-HEADER-017: still only the pipeline writes it).

- *Alternative:* store `readFields` / `isReconciled` in new columns. Rejected: they are pipeline
  bookkeeping of the extraction snapshot, never edited nor filtered; a column costs YAML, regen and a
  migration for nothing.
- *Alternative:* derive them from the trace. Rejected: no step reads the trace to decide the flow
  (BR-BPP-PURCHASE-INVOICE-HEADER-061 successor, main spec).

### D6. Step 2 decision and routing with existing edges only (brief C7, C9)

"Doubt open" = document classification `DOUBTFUL` (read as today by the doubt reader) and
`doubtAcceptedAt` null. The decision function returns `{ requestedFields, isReconciliationRequested,
isDoubtOpen }`: profile fields not in `stepTwo.readFields`; the reconciliation when the doubt is open
and `stepTwo.isReconciled` is not true; reason kinds `PROFILE_FIELD` and `DOUBTFUL` (replacing
`LOW_CONFIDENCE`, `DOUBT_CAUSE`). Step 2 is needed when there are fields **or the doubt is open**.
The routing therefore drops the "doubtful without concluded supplier → `IN_REVIEW`" branch: an open
doubt always goes to `EXTENDING`. The worker calls the model only for fields or a pending
reconciliation; with nothing to ask it writes only the move. The end state is `IN_REVIEW` +
`DOUBTFUL_DOCUMENT` when the doubt is open, `EXTRACTED` otherwise. This replaces
`is-doubt-unresolved` and `find-doubt-causing-fields` (deleted) and the `confidenceThreshold` read.

Why through `EXTENDING` even with nothing to ask: `IN_REVIEW` → `IN_REVIEW` and `ERROR` → `IN_REVIEW`
do not exist, and edges are seeded once, so a new edge would not reach installed databases. The
existing automatic `IN_REVIEW`/`RECEIVED` → `EXTENDING` and `EXTENDING` → `IN_REVIEW` edges, plus the
manual `ERROR` → `EXTENDING`, cover every return. BR-BPP-PURCHASE-INVOICE-HEADER-056 and -050 stay
literally true.

- *Alternative:* a self-transition `IN_REVIEW` → `IN_REVIEW` in the reprocess. Rejected: needs a new
  edge in every installed database and a migration of state-machine rows.
- *Alternative:* keep -062 (no step 2 without a supplier). Rejected by brief C7 / doc-15 Flow 3–4:
  the reconciliation does not depend on the supplier.

Consequence (accepted): a doubtful invoice without a concluded supplier reaches `IN_REVIEW` with
`DOUBTFUL_DOCUMENT` only; `WITHOUT_SUPPLIER` appears after accept review, in `PROCESSING`. Accept
review still requires a supplier, so the reviewer assigns one first (unchanged precondition).

Reconciled fields: while the reconciliation is requested, `supplierInvoiceNumber`, `invoiceDate`,
`supplierTin`, `currencyCode`, `subtotal`, `taxAmount`, `totalAmount` are removed from the profile
request; their profile context goes to the reconciliation block and they are recorded as read.

### D7. One Sonnet call carries profile fields and reconciliation (brief C3, C4)

The step 2 request type gains `reconciliation: { stepOneReading, doubtReasons, fieldContexts } |
null`; `stepOneReading` comes from the `extractedData` header, positions and breakdown, so it works for
invoices read before this change. The answer type gains `reconciliation: { actions, reconciled,
humanReviewReason, values } | null`. The JSON schema includes the reconciliation block only when
requested. The step 2 prompt is doc-15's measured step 2 prompt adapted: it targets
`subtotal + taxAmount = totalAmount` (no `grossAmount`/`discountAmount`), says a commission is a
negative line already in the step 1 reading, asks `evidence` as a list of literal fragments and an
`operation { operands, operator, result }` per action. Prompt version constant
`BUSINESS_PARTNER_PORTAL_STEP_TWO_PROMPT_VERSION = 'step-two-2'`; the model id comes from the existing
key. The empty adapter answers `reconciliation: null`.

- *Alternative:* a second call for the reconciliation. Rejected: doc-15 Flow 3 asks one call; it
  sends the document once.

### D8. Arithmetic check and application (brief C5)

A pure `businessPartnerPortalEvaluateReconciliationActions(actions, snapshotHeader, currentHeader)`
returns one outcome per action (`CONFIRMED`, `APPLIED`, `INVALID_ARITHMETIC`, `KEPT_HUMAN_CORRECTION`,
`SUPERSEDED`, `NOT_APPLICABLE`, `UNREADABLE`) and the header changes, per the step 2 spec. Operations
are checked in integer cents with a tolerance of 1 cent. Text values reuse the column read rules of
step 2 (country/currency upper-case, column length). Applied values go into the header update and the
snapshot header in the move transaction (HR-PERSISTENCE-001: the existing invoice update computes the
delta with `Obj.diffAtomic`). Valid actions apply whether `reconciled` is true or false.

- *Alternative:* apply `values` (the reconciled values) directly. Rejected: doc-15 decision 6 — only
  arithmetic the code checked may change a figure; `values` is kept in the trace.

### D9. Reconciliation trace (brief C6)

New `eventType` `EXTRACTION_STEP_TWO_RECONCILED` in `purchase-invoice-trace.module.yaml`. Detail:
`{ model, promptVersion, reconciled, humanReviewReason, values, actions: [{ ...answered, outcome }] }`.
`EXTRACTION_STEP_TWO_FIELDS_READ` gains `model` and `promptVersion` and loses `stepOneConfidence`.
Both are written by the state mover's `inTransaction` callback of the move. The unused enum option
`EXTRACTION_STEP_TWO_REQUESTED` is left alone (YAGNI: no incident).

### D10. `doubtAcceptedAt` (brief C8)

New YAML property `doubtAcceptedAt` (`timestamp`/dateTime, nullable, not in create/update inputs) on
`purchase-invoice-header`. The accept-review handler adds `doubtAcceptedAt: now` to `invoiceChanges`
of its manual move (HR-FLOWS-001: same composite handler). The generic transition does not stamp it:
it stays a literal move (golden rule 1: the framework does not infer that a move accepted the doubt).

### D11. Preview warning and frontend (brief C13)

Backend: the preview emits `DOUBT_REASON` warnings (`detail: { code, ...detail }`) from
`extractedData.doubtReasons` while the doubt is open, replacing `DOUBTFUL_FIELD` and its threshold
read (-064 successor, extends BR-BPP-PURCHASE-INVOICE-HEADER-018).

Frontend (`frontend/src/app/domains/admin/apps/business-partner-portal/`):

- New presentational component `purchase-invoice-header/ui/purchase-invoice-doubt-panel.component.ts`
  (inputs `reasons`, `reconciliation`; no services), built with Spartan `hlmCard` + `hlmAlert`
  (layout-design-system), one row per action: field label, kind, `from → to`, the operation rendered
  as `a − b = r`, evidence fragments as quoted list items, explanation, outcome badge; an
  `INVALID_ARITHMETIC` action carries a destructive badge "Not applied: arithmetic does not hold".
- The form container computes `doubtReasons()` from the preview warnings with code `DOUBT_REASON`
  and `reconciliation()` from the latest `EXTRACTION_STEP_TWO_RECONCILED` trace in the already-loaded
  `traces` (pure function in `data-access/purchase-invoice-review.derive.ts`), and renders the panel
  while the invoice holds `DOUBTFUL_DOCUMENT`, replacing the `doubtful-field` alerts.
- Remove `ocrConfidenceScore` (supplier-document list column, form, GraphQL) and header
  `discountAmount` (GraphQL fragments, i18n, any column) — most via regen, the rest by hand.
- i18n keys in `es` and `en` for reason codes, kinds and outcomes.

- *Alternative:* a new GraphQL field for the reconciliation. Rejected: the traces are already loaded
  by the screen; a new field adds a resolver for data the client has.

### D12. Business rules: derogate, not exception

Each touched rule is derogated and replaced by a new id (lifecycle: semantics change → new id), as
the proposal lists; doc-15 settles each contradiction, so no exception coexists. New ids exist only
after `/business-rules:promote`, which runs after archive. So in this change every touched function
keeps (or adds) the `@rule` tags of the active rules it implements and that stay (-017, -018, -040,
-048, -052, -056, SD-005, SD-007, SD-016), and drops the tags of the rules this change derogates
(SD-014, SD-025, -023, -030, -061, -062, -064, -067). The post-archive promote task adds the new ids to
the same functions.

### D13. Test strategy and runners

TDD, red → green → refactor, per task:

- Backend unit (Vitest): `pnpm --filter aurora-back test <path-to-spec>` — pure functions (doubt
  check, step 1 request/answer mapping, decision, action evaluation, prompt-schema builders), adapter
  with the SDK client stubbed (stop reasons, streaming call params), worker and handlers with ports
  stubbed.
- Backend e2e: `pnpm --filter aurora-back test:e2e test/acceptance/business-partner-portal/purchase-invoice-doubtful-extraction.e2e-spec.ts`
  with the OCR and step 2 ports overridden by stubs; run only against a database copy whose schema
  carries the `_sdd` suffix (`DATABASE_SCHEMA=<schema>_sdd`) and `REDIS_DB=3`, never the shared
  database.
- Frontend: from `frontend/`, `npx ng test --include='src/app/domains/admin/apps/business-partner-portal/**/<file>.spec.ts' --watch=false`.
- Generated files are not TDD'd (the next `catalyst generate` owns them).

Each new test must fail when the logic it covers is broken (e.g. the arithmetic test flips with a
1-cent change; the routing test fails if the open-doubt branch is removed).

## Risks / Trade-offs

- [Reconciled header no longer matches the unchanged lines] → the reviewer sees
  `TOTAL_AMOUNT_MISMATCH` and the doubt panel; the invoice is always reviewed (decision 7).
- [Prompt tuned on 27 invoices; real accuracy lower] → every doubt goes to review; reader and prompt
  version are stored for measuring a new prompt (decision 9).
- [All documents now go to Anthropic] → covered by the security review; the key stays fail-closed.
- [A generic manual move leaves the doubt open, so a later reprocess returns to review] → intended:
  only accept review closes the doubt (decision 8).
- [Old doubtful invoices get one reconciliation on their next return] → bounded cost (~0.035 $),
  it is "something new to read" (Flow 6).
- [Doubtful invoice without supplier loses the early supplier issue] → see D6 consequence.

## Migration Plan

1. YAML (with `catalyst-schema`): drop `ocrConfidenceScore` from `supplier-document.module.yaml`; drop
   `discountAmount`, add `doubtAcceptedAt`, fix the `totalAmount` and `extractedData` descriptions in
   `purchase-invoice-header.module.yaml`; add `EXTRACTION_STEP_TWO_RECONCILED` to the trace
   `eventType`.
2. `pnpm cli:build`, then `node packages/cli/bin/run.js generate back module
   --name=business-partner-portal/<module> --force` and `generate front module ...` for
   `supplier-document`, `purchase-invoice-header`, `purchase-invoice-trace`.
3. Reconcile every `.origin` hunk by hunk with `catalyst origin diff/accept/reject <file>`
   (HR-CODEGEN-001); revert regen changes to `business-partner-portal.seed.ts`,
   `business-partner-portal.navigation.ts` and `business-partner-portal-icons.providers.ts`.
4. `pnpm db:generate --name purchase-invoice-doubt-accepted` (drops the two columns, adds
   `doubt_accepted_at`).
5. Key-values: remove the three threshold entries from the seed and add
   `documentExtraction.model = claude-haiku-5-5`. Existing databases lose the three rows through a
   custom Drizzle migration, `pnpm db:generate --name delete-extraction-threshold-key-values --custom`,
   whose `migration.sql` is `DELETE FROM tools_key_value WHERE key IN (...)`. It runs with the
   schema migrations on every installation, with no manual activation (a tools migration would need
   activation and `run-scripts` per installation). The seeder inserts the new model key at boot.
6. Environment: remove `AZURE_DOCUMENT_INTELLIGENCE_*` from the package manifest and the encrypted
   `.env` of each installation; `ANTHROPIC_API_KEY` is already present where step 2 runs.
7. Rollback: revert the PR and the migration (`ocr_confidence_score` and `discount_amount` come back
   empty; the threshold rows are re-seeded by the old seed).
