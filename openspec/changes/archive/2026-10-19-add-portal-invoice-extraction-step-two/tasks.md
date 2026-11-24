## 1. Schema, snapshot and configuration

- [x] 1.1 Edit `blueprint/business-partner-portal/purchase-invoice-trace.aurora.yaml` (load `.claude/skills/catalyst-schema/SKILL.md` first): add the enum options `EXTRACTION_STEP_TWO_REQUESTED`, `EXTRACTION_STEP_TWO_FIELDS_READ` and `REQUIRED_EXTRACTION_FIELDS_MISSING`, and describe each detail shape in the `eventType` and `detail` descriptions (design D1, D5, D8). Do the same for the `EXTRACTION_HANDLER_ERROR` steps `EXTRACTION_STEP_TWO` and `EXTRACTION_STEP_TWO_ENQUEUE`. Extend the `extractedData` description in `purchase-invoice-header.aurora.yaml` with `extraFields`. Regenerate both modules with `catalyst generate` and reconcile every `.origin` (HR-CODEGEN-001). Verify that `pnpm --filter aurora-back exec tsc --noEmit -p tsconfig.json` passes, that `BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum` has the three values, and that `pnpm db:check` exits 0.
- [x] 1.2 RED: in `business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts`, assert that `extractedData.extraFields` holds `{ name, value, confidence }` for every OCR extra field, an empty list without them, and leaves the other snapshot keys unchanged. Verify it fails.
- [x] 1.3 GREEN: add `extraFields` to `BusinessPartnerPortalPurchaseInvoiceExtractedData` and to the mapping, citing `@rule BR-BPP-PURCHASE-INVOICE-HEADER-023` and `-017`. Verify the spec of 1.2 and `business-partner-portal-purchase-invoice-create-from-extraction.service.spec.ts` pass.
- [x] 1.4 Add the key-value keys `businessPartnerPortal.extractionStepTwo.confidenceThreshold` (NUMBER, value null), `.model` (STRING, `claude-sonnet-5-5`) and `.batchMode` (BOOLEAN, `false`) to `BusinessPartnerKeysEnum` and to the `keyValues` of `business-partner-portal.seed.ts`, with fixed UUIDs and descriptions. Verify `business-partner-portal.seed.spec.ts` (extend it) passes.
- [x] 1.5 Add the queue `business-partner-portal-extraction-step-two` to `@config/bullmq/business-partner-portal-queue.constants.ts` (name and retention) and to `business-partner-portal-queue.module.ts`, with an options factory that reads `BPP_EXTRACTION_STEP_TWO_MAX_ATTEMPTS` (5) and `BPP_EXTRACTION_STEP_TWO_BACKOFF_MS` (2000, exponential). Add it to `@app/queue-manager/queue-registry.providers.ts`. Test-first in the queue module spec: write the options-factory test, see it fail, then implement. Verify the spec passes.

## 2. States and data migration

- [x] 2.1 RED: in `business-partner-portal-purchase-invoice-header-state-machine.registration.spec.ts`, assert two things. `EXTENSION_IN_PROGRESS` must exist (ENTRY) and `EXTENSION_FAILED` (REVIEW). The five edges must exist: automatic `EXTRACTED→EXTENSION_IN_PROGRESS`, `EXTENSION_IN_PROGRESS→EXTRACTED` and `EXTENSION_IN_PROGRESS→EXTENSION_FAILED`; manual `EXTENSION_FAILED→EXTENSION_IN_PROGRESS` and `EXTENSION_FAILED→EXTRACTED`. Verify it fails.
- [x] 2.2 GREEN: add both states (codes, names, colors, sort) and the edges to `initialConfiguration` and to `BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE` (design D9). Verify the spec of 2.1 passes.
- [x] 2.3 From `backend/`, run `pnpm db:generate --name add-purchase-invoice-extension-states --custom` and fill `migration.sql`. Insert both states and the five transitions into the existing `BusinessPartnerPortalPurchaseInvoiceHeader` machine, idempotently (`WHERE NOT EXISTS` by state code and by from/to/mode), with no roles, and write nothing when the machine does not exist. Put a header comment with the reason (BR-AUTOMATION-STATE-MACHINE-005). Verify that `pnpm db:check` exits 0 and that a read-only `pnpm db:query` of the statement's SELECT parts resolves the machine id.

## 3. Step 2 port, empty adapter and composition

- [x] 3.1 RED: write the spec of the empty adapter. It must always answer `completed` with no header values and no line values, whatever the request. Verify it fails.
- [x] 3.2 GREEN: create `@app/business-partner-portal/shared/extraction-step-two/`. It holds the abstract port (`submit`/`collect`, request: document, requested fields, positions; answer: header and lines by `positionNumber`; pending ref), the empty adapter and its barrel (two-barrel rule; port and types only in the `shared` barrel, no SDK). Verify the spec of 3.1 passes.

## 4. Anthropic adapter (load `claude-api` skill and `backend/.claude/skills/catalyst-provider-composition/SKILL.md` first)

- [x] 4.1 RED: adapt from `git show 86f9803e1:<path>` the specs of the API-key resolver (missing, blank and set cases; the message names `ANTHROPIC_API_KEY` and never holds a value), the request builder (document or image block by media type; every requested field with scope, code, dictionary context, profile context and admitted values; positions as locators; `output_config.format` schema with `header[]` and `lines[].positionNumber`; the model from its argument) and the answer mapper (valid answer, missing fields kept as null, malformed JSON and wrong types rejected without casts). Verify they fail.
- [x] 4.2 GREEN: create `@app/business-partner-portal/anthropic/` (`index.ts`, `infrastructure/`, `shared/functions/`, `shared/types/`) with the resolver, builder and mapper (design D3, D6; HR-ACL-001: type guards only). Verify the specs of 4.1 pass.
- [x] 4.3 RED: write the adapter spec with a faked client. It must cover the following:
  - the constructor throws without the key;
  - direct mode returns `completed` with the mapped answer;
  - batch mode creates a batch and returns `pending` with an opaque ref;
  - `collect` returns pending while processing, the answer once ended, and an error for an errored or missing result;
  - a refusal or a `max_tokens` stop raises an unrecoverable error;
  - model and batch mode are read from key-value on every submit, and a missing model is unrecoverable.

  Verify it fails.
- [x] 4.4 GREEN: implement the Anthropic adapter, adapting the T-271 client calls. Verify the spec of 4.3 passes.
- [x] 4.5 RED: in `@config/business-partner-portal/business-partner-portal.providers.spec.ts`, assert that the step 2 port binds by `useClass` to the Anthropic adapter. In `business-partner-portal-azure-sdk-isolation.spec.ts` (or a sibling Anthropic isolation spec), assert that importing the core barrels never loads `@anthropic-ai/sdk`. Verify that they fail, and that the isolation guard fails when a core barrel re-exports the adapter.
- [x] 4.6 GREEN: bind the port in `business-partner-portal.providers.ts` (no env read, no ternary) and update its header comment. Verify the specs of 4.5 pass.

## 5. Decision, reconciliation and required check (pure functions)

- [x] 5.1 RED: write the decision function spec (design D4):
  - profile with one field;
  - low confidence only;
  - null threshold;
  - an invalid threshold fails;
  - a low-confidence field outside the dictionary is ignored;
  - a low-confidence field outside the profile is requested with dictionary context only;
  - a LINE code is requested for all positions;
  - the reasons are reported.

  Verify it fails.
- [x] 5.2 GREEN: implement it in `shared/extraction-step-two/`, citing `@rule BR-BPP-PARTNER-EXTRACTION-FIELD-001`. Verify the spec of 5.1 passes.
- [x] 5.3 RED: write the reconciliation function spec (design D5):
  - `REPLACED` when current equals extracted;
  - `KEPT_HUMAN_CORRECTION` when they differ;
  - `NOT_FOUND` for a missing answer and for an unconvertible value (raw text kept);
  - `EQUAL`;
  - `isDiscrepant` only when both values exist and differ;
  - a gap filled is not discrepant;
  - a line field matched per `positionNumber`;
  - an unknown `positionNumber` dropped and listed;
  - header custom fields compared against `extraFields`, and treated as empty without it;
  - line custom fields treated as extracted empty;
  - the snapshot updates (value with null confidence; entry added for a new header custom field);
  - the trace entries carry every field of the spec.

  Verify it fails.
- [x] 5.4 GREEN: implement it, citing `@rule BR-BPP-PURCHASE-INVOICE-HEADER-017` and `-023`. Verify the spec of 5.3 passes.
- [x] 5.5 RED: write the required-check function spec (design D8):
  - header fixed field missing (null, blank, empty list);
  - custom field missing;
  - LINE field missing on one position, with the position listed;
  - all present;
  - optional fields ignored.

  Verify it fails.
- [x] 5.6 GREEN: implement it. Verify the spec of 5.5 passes.

## 6. Pipeline split, required check and pause

- [x] 6.1 RED: in `business-partner-portal-purchase-invoice-header-state-mover.service.spec.ts`, assert that an optional in-transaction callback runs with the move's transaction, and that a callback failure rolls the move back. In `...state-entered.service.spec.ts`, assert that entering `EXTENSION_IN_PROGRESS` calls the step 2 producer with the invoice id, and that entering `EXTENSION_FAILED` sends `INVOICE_IN_REVIEW`. Write a producer spec: jobId `${invoiceId}-${instant}`, payload `{ invoiceId }` only, and on a failed enqueue an `EXTRACTION_HANDLER_ERROR` trace (step `EXTRACTION_STEP_TWO_ENQUEUE`) plus a move to `EXTENSION_FAILED`. Verify they fail.
- [x] 6.2 GREEN: implement the mover callback, the `id` on the entered-invoice type, the state-entered branch and the producer (design D1, D2). Verify the specs of 6.1 pass.
- [x] 6.3 RED: in `business-partner-portal-purchase-invoice-identification.service.spec.ts`, cover the full pipeline:
  - **First pass, step 2 needed.** Resolve → `identifySupplier()` → decision, then pause: the `EXTRACTION_STEP_TWO_REQUESTED` trace (outcome, `isSupplierAssociated`, reasons) is written in the mover's transaction, and no `main()`, verdict, duplicate or tax runs.
  - **First pass, step 2 not needed.** The required check runs, then `main()` → verdict → duplicate → tax.
  - **`RE_IDENTIFICATION`.** It never decides step 2 and always runs the required check.
  - **Required field missing.** The invoice moves to `IN_REVIEW` with the `REQUIRED_EXTRACTION_FIELDS_MISSING` trace, and the pipeline stops before `main()`.
  - **`resume(invoiceId)`.** It reads the latest REQUESTED trace, calls neither resolve nor `identifySupplier()`, passes the recorded outcome (with `ASSIGNED_BY_RULE` when associated) to the verdict, and fails visibly without a trace.
  - **Business `DELETE`.** It still stops before the verdict.

  Verify the new tests fail.
- [x] 6.4 GREEN: split the identification service into the first half and `resume` (design D1, D8). Add the required-check service (profile, columns, positions, `readByKey`) and the decision call for origin `IDENTIFICATION`. Update the JSDoc, the seam comment in `...identification.types.ts`, and the `@rule BR-BPP-PURCHASE-INVOICE-HEADER-024` and `-007` citations. Verify the spec of 6.3 and the specs of the completion service, transition handler, force-duplicate, released listener and edition service pass unchanged in their assertions on the call they make.

## 7. Step 2 job

- [x] 7.1 RED: write the worker spec with fakes. It must cover the following:
  - it does nothing unless the invoice is in `EXTENSION_IN_PROGRESS`;
  - it builds the request from persisted data (document from storage with media type, `extractedData`, header, positions, current custom values, profile, decision);
  - **direct success:** one transaction writes the columns through the update services, the custom values through `saveByKey` with the transaction, the snapshot and the `EXTRACTION_STEP_TWO_FIELDS_READ` trace; then the move to `EXTRACTED` and `resume`;
  - **pending batch:** `updateData` with the ref, `moveToDelayed` and `DelayedError`, no failure write;
  - a later pass collects with the stored ref;
  - **exhausted attempts:** an `EXTRACTION_HANDLER_ERROR` trace with step `EXTRACTION_STEP_TWO` and a move to `EXTENSION_FAILED`;
  - an unrecoverable error fails at once;
  - a non-exhausted failure writes nothing;
  - a failure-handler write error is logged, not thrown;
  - the empty adapter traces every field `NOT_FOUND` and resumes.

  Verify it fails.
- [x] 7.2 GREEN: implement the worker (`@Processor` on the new queue) and the step 2 writer service (design D5, D7). Cite `@rule BR-BPP-PURCHASE-INVOICE-HEADER-017` in the writer. Verify the spec of 7.1 passes.
- [x] 7.3 Register the worker, producer, writer, required-check service and decision dependencies in `backend/src/@api/business-partner-portal/business-partner-portal.module.ts` (in place, HR-MODULES-001, HR-CODEGEN-001). Verify that `tsc --noEmit` passes. Then ask the user to run the `AppModule` compile probe (`backend/test/app.e2e-spec.ts`, shared database), and verify it passes.

## 8. Owner action and documentation

- [ ] 8.1 Owner action (secret, not done by an agent): `ANTHROPIC_API_KEY` in the local `backend/.env` (plain text, gitignored; `backend/.sops.yaml` only encrypts it for a deployment) and in each deployment environment before merge. Local part done and verified 2026-10-18: the `AppModule` compile probe boots with the Anthropic adapter wired. Deployment part pending the owner.
- [x] 8.2 Update `blueprint/business-partner-portal/CONTEXT.md`. Describe the pipeline order with the step 2 pause and resume and the required check, the two states and their exits, the three trace events and `extractedData.extraFields`. Verify that no remaining text says the identification goes straight from the identification rules to the business rules.

## 9. Verification

- [x] 9.1 Run `npx prettier --write` over the touched backend files only, then `pnpm back:lint`, `pnpm hr:lint-barrels` and `pnpm --filter aurora-back test src/@app/business-partner-portal/ src/@config/`. Verify all exit 0 and green.
- [x] 9.2 SPEC CONFORMITY, in FRESH context, by a read-only verifier (Read/Grep/Glob, plus Bash for scoped tests; it edits nothing), not the implementer. Walk every requirement and scenario of the three delta specs under `specs/` and classify each as implemented, partial or missing, with file:line and the covering test. Checked boxes are not evidence. Any partial or missing item returns to implementation before 9.3.
- [x] 9.3 SECURITY: run `/security-review` over the change's diff in FRESH context, not by the implementer. The surface is the `ANTHROPIC_API_KEY` secret from the SOPS env, the fail-closed resolver, the external Anthropic API call carrying invoice documents, and logs or traces that must never hold the key. Fix the confirmed findings before 9.4.
- [x] 9.4 FINAL verification in FRESH context, not by the implementer: `judgment-day` with two blind judges (Complex). The orchestrator verifies every severe finding against the code, fixes it, and runs one scoped re-judge. The judges also check test quality ("would this test fail if the logic broke?"), for example the no-overwrite, resume-without-resolve and required-check tests. There is no `/code-review high`, because `packages/` is not touched.

## 10. After archive

- [x] 10.1 After `/opsx:archive`, run `/business-rules:promote`. It derogates BR-BPP-PURCHASE-INVOICE-HEADER-024 and scaffolds its successor and the six other new rules (including the extensions of -007 and -023) in `blueprint/business-partner-portal/business-rules/purchase-invoice-header.md`. Fill each body (Spanish) and set it `active`. Replace the `@rule BR-BPP-PURCHASE-INVOICE-HEADER-024` citations in the touched code with the successor id, and add the new ids to the decision, reconciliation, worker, required-check and snapshot code. Refresh the pointers to -024 in the related rules. Verify that `pnpm br:generate && pnpm br:validate` exit 0.
