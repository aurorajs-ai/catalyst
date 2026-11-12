TDD is active for every hand-written task: write the failing test, run it and see it fail, then
implement. Backend unit runner: `pnpm --filter aurora-back test <spec path>`. Backend e2e runner:
`pnpm --filter aurora-back test:e2e <spec path>`, only against a database copy whose schema carries
the `_sdd` suffix (`DATABASE_SCHEMA=<schema>_sdd`) and `REDIS_DB=3`, never the shared database; any
app boot of this change uses the same two variables. Frontend runner, from `frontend/`:
`npx ng test --include='<spec glob>' --watch=false`. BPP = `backend/src/@app/business-partner-portal`.
Rule citations: a touched function keeps or adds the `@rule` of the active rules it implements and
drops the tags of the rules this change derogates (design D12).

## 1. Schema, regeneration and migrations

- [x] 1.1 Edit the YAMLs with `catalyst-schema`: remove `ocrConfidenceScore` from
  `cliter/business-partner-portal/supplier-document.module.yaml`; in `purchase-invoice-header.module.yaml`
  remove `discountAmount`, add `doubtAcceptedAt` (nullable date-time, not in create/update inputs), and
  fix the `totalAmount` description (no discount term) and the `extractedData` description (no
  confidence; lists `extraFields`, `doubtReasons`, `stepTwo`); add `EXTRACTION_STEP_TWO_RECONCILED` to
  the `eventType` options of `purchase-invoice-trace.module.yaml`. Verify: `git diff cliter/` shows only
  these edits.
- [x] 1.2 `pnpm cli:build`, then `node packages/cli/bin/run.js generate back module --name=business-partner-portal/<m> --force`
  and `generate front module` for `supplier-document`, `purchase-invoice-header` and
  `purchase-invoice-trace`. Reconcile every `.origin` hunk by hunk with `catalyst origin diff/accept/reject <file>`
  (HR-CODEGEN-001), revert regen changes to `business-partner-portal.seed.ts`,
  `business-partner-portal.navigation.ts` and `business-partner-portal-icons.providers.ts`. Verify: no
  `.origin` file remains and `git diff` holds only the three properties and the enum option.
- [x] 1.3 `pnpm db:generate --name purchase-invoice-doubt-accepted`. Verify: the migration drops
  `supplier_document.ocr_confidence_score` and `purchase_invoice_header.discount_amount`, adds
  `purchase_invoice_header.doubt_accepted_at`, and `pnpm db:check` exits 0.
- [x] 1.4 `pnpm db:generate --name delete-extraction-threshold-key-values --custom` and fill
  `migration.sql` with `DELETE FROM tools_key_value WHERE key IN ('businessPartnerPortal.documentExtraction.discardThreshold', 'businessPartnerPortal.documentExtraction.doubtThreshold', 'businessPartnerPortal.extractionStepTwo.confidenceThreshold');`.
  Verify: `pnpm db:check` exits 0.
- [x] 1.5 Apply both migrations to the `_sdd` database copy (never the shared database). Verify: the two
  columns are gone, `doubt_accepted_at` exists and the three key-value rows are absent.

## 2. Backend step 1: Claude reads the document

- [x] 2.1 Test first: update the port types specs and write
  `anthropic/shared/functions/business-partner-portal-anthropic-build-step-one-request.function.spec.ts`
  (model, `max_tokens: 32000`, `output_config` with JSON schema and `effort: 'high'`, PDF document block,
  PNG/JPEG/WebP image block, unsupported type rejected, extra-field names listed, schema with no
  `discountAmount`) and `...-anthropic-map-step-one-answer.function.spec.ts` (values mapped, null kept,
  unrequested extra field dropped, empty extra field omitted, invalid shape rejected). Verify: both
  fail.
- [x] 2.2 Implement: new port result types in `BPP/shared/invoice-ocr/` (design D1: classification,
  `extraFields {name,value}`, `reader`, `reading`, input `{content, mediaType, extraFieldNames}`, no
  confidence/tables/rawResponse), the provider-neutral unrecoverable error with its codes, the prompt
  `step-one-3` text and version constant (design D3), the request builder (extract the document block
  shared with step 2) and the answer mapper (HR-ACL-001: no `as unknown as`). Verify: 2.1 specs pass.
- [x] 2.3 Test first: `anthropic/infrastructure/business-partner-portal-anthropic-invoice-ocr.service.spec.ts`
  with the SDK client stubbed: reads `businessPartnerPortal.documentExtraction.model` on every call,
  calls `messages.stream(...).finalMessage()`, checks `stop_reason` before content (`refusal` →
  `MODEL_REFUSED`, `max_tokens` → `ANSWER_TRUNCATED`), missing key → `CONFIG_MISSING` without a call,
  API 429/5xx rethrown as retriable, reader holds model and prompt version, missing
  `ANTHROPIC_API_KEY` fails construction naming the variable. Verify: it fails.
- [x] 2.4 Implement the adapter, add `BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_MODEL` to
  `BusinessPartnerKeysEnum`, export it from the `anthropic` sub-barrel only (HR-BARRELS-002/005), and
  bind it in `@config/business-partner-portal/business-partner-portal.providers.ts` (update its spec).
  Verify: 2.3 and the providers spec pass, and `business-partner-portal-anthropic-sdk-isolation.spec.ts`
  still passes.

## 3. Doubt check and supplier-document extraction

- [x] 3.1 Test first: `BPP/shared/purchase-invoice-extraction/business-partner-portal-check-extraction-doubt.function.spec.ts`:
  each reason (`MODEL_REQUESTED_REVIEW` with the review reason, `MISSING_INVOICE_NUMBER`,
  `MISSING_INVOICE_DATE`, `MISSING_TOTAL`, `TOTALS_DO_NOT_RECONCILE` with amounts and difference), a
  1-cent difference is not doubtful and a 2-cent one is, null subtotal or tax counts as 0, a clean
  invoice has no reason. Verify: it fails.
- [x] 3.2 Implement the pure doubt check (design D4). Verify: 3.1 passes.
- [x] 3.3 Test first: update `...-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts` (no
  confidence in the snapshot, `extraFields {name,value}`, `doubtReasons` stored, no header
  `discountAmount`, Europcar negative commission line gives base 199.87, tax 35.67, total 235.54, line
  amount reconciliation and breakdown-rate deduction unchanged) and
  `...-supplier-document-extraction.worker.spec.ts` (no threshold read; `NOT_INVOICE`/`DISCARDED`,
  `DOUBTFUL`, `INVOICE` by the doubt check; `ocrData = {reader, reading}`; no `ocrConfidenceScore`; no
  CIF from the text; the unrecoverable port error → document `ERROR` with its code and no retry; other
  errors retried). Verify: both fail.
- [x] 3.4 Implement the mapper and worker changes; drop `readLegalEntityTin`. Cite
  BR-BPP-SUPPLIER-DOCUMENT-005, -007, -016 and BR-BPP-PURCHASE-INVOICE-HEADER-017 where those
  functions implement them; drop the SD-014, SD-024/-025, -023 and -030 tags. Verify: 3.3 passes.
- [x] 3.5 Relax the snapshot types and `isSnapshot` guard so `confidence` is not required and old
  confidence keys are ignored (test first in the decision service spec: an old snapshot with
  confidences and a new one without both read). Cite BR-BPP-PURCHASE-INVOICE-HEADER-017. Verify: spec
  passes.

## 4. Step 2: decision, reconciliation and worker

- [x] 4.1 Test first: rewrite `BPP/shared/extraction-step-two/business-partner-portal-decide-extraction-step-two.function.spec.ts`:
  profile fields not in `stepTwo.readFields` only; reconciliation only while the doubt is open and not
  reconciled; the seven reconciled fields leave the profile request and go to the reconciliation
  context; doubt open with nothing new still needs step 2; accepted doubt never requests reconciliation;
  no threshold. Verify: it fails.
- [x] 4.2 Implement the decision function and decision service (reason kinds `PROFILE_FIELD`,
  `DOUBTFUL`; doubt open = document `DOUBTFUL` and `doubtAcceptedAt` null; no `confidenceThreshold`
  read); delete `find-doubt-causing-fields` and `is-doubt-unresolved` with their specs; simplify the
  doubt reader to the classification. Drop the -061/-064 tags. Verify: 4.1 passes.
- [x] 4.3 Test first: `...-evaluate-reconciliation-actions.function.spec.ts`: `CONFIRMED`; `add`,
  `subtract`, `none` within 1 cent; a 1-cent-off result; amount field without operation; `to` ≠ result;
  `KEPT_HUMAN_CORRECTION`; `SUPERSEDED` then `APPLIED`; `NOT_APPLICABLE`; `UNREADABLE` (bad currency,
  too-long text); applied even with `reconciled: false`. Verify: it fails.
- [x] 4.4 Implement the pure evaluation (design D8). Verify: 4.3 passes.
- [x] 4.5 Test first: extend `anthropic/shared/functions/...-build-step-two-request.function.spec.ts`
  (reconciliation block only when requested, step 1 reading from the snapshot, doubt reasons, field
  contexts, `effort: 'high'`, `max_tokens: 32000`, prompt `step-two-2` with negative-line and
  `subtotal + taxAmount = totalAmount` rules, evidence as list, operation object) and
  `...-map-step-two-answer.function.spec.ts` (reconciliation parsed, invalid shape rejected), and
  `...-anthropic-extraction-step-two.service.spec.ts` (direct mode streams and checks `stop_reason`;
  batch mode sends the same params). Verify: they fail.
- [x] 4.6 Implement the request, answer and adapter changes, the step 2 port types, the prompt version
  constant and the empty adapter's `reconciliation: null`. Verify: 4.5 passes.
- [x] 4.7 Test first: update `...-extraction-step-two.worker.spec.ts`: no call with nothing to ask
  (doubt open → `IN_REVIEW` + `DOUBTFUL_DOCUMENT`); doubtful run applies valid actions to header and
  snapshot, writes `EXTRACTION_STEP_TWO_RECONCILED` (model, prompt version, outcomes) and
  `stepTwo.{readFields,isReconciled}` in the move transaction and ends in `IN_REVIEW` +
  `DOUBTFUL_DOCUMENT` whether `reconciled` is true or false; non-doubtful ends in `EXTRACTED`;
  `stepTwoDiscrepancies` only from profile fields; `FIELDS_READ` trace has model and prompt version and
  no `stepOneConfidence`; a failed run writes nothing and leaves `isReconciled` false. Verify: it fails.
- [x] 4.8 Implement the worker changes. Cite BR-BPP-PURCHASE-INVOICE-HEADER-017 and -048; drop the
  -061 tag. Verify: 4.7 passes.

## 5. Routing, accept review, reprocess and preview

- [x] 5.1 Test first: update `...-extraction-routing.service.spec.ts` and
  `...-extraction-completion.service.spec.ts`: a doubtful invoice without a concluded supplier moves to
  `EXTENDING` (no supplier issue, no direct `IN_REVIEW`); doubt open with nothing new → `EXTENDING`;
  nothing to read and not doubtful → `EXTRACTED`; failed save → `IN_REVIEW` + `EXTRACTION_FAILED`
  unchanged. Verify: it fails.
- [x] 5.2 Implement the routing change. Keep the BR-BPP-PURCHASE-INVOICE-HEADER-040 and -056 tags;
  drop -062 and SD-024. Verify: 5.1 passes.
- [x] 5.3 Test first: update the accept-review handler spec: `doubtAcceptedAt` is set in the move's
  `invoiceChanges`; preconditions unchanged; refused outside the doubt with `doubtAcceptedAt` untouched;
  the generic transition handler spec asserts it never sets `doubtAcceptedAt`. Verify: it fails.
- [x] 5.4 Implement it in the accept-review handler (HR-FLOWS-001: same composite handler). Cite
  BR-BPP-PURCHASE-INVOICE-HEADER-052; drop -067. Verify: 5.3 passes.
- [x] 5.5 Test first: update the reprocess handler spec (doubt open and reconciled → `EXTENDING`, then
  the job without a model call → `IN_REVIEW`; accepted doubt with nothing new → `EXTRACTED`) and the
  preview spec (`DOUBT_REASON` per stored reason while the doubt is open; none once accepted; no
  `DOUBTFUL_FIELD`). Verify: both fail.
- [x] 5.6 Implement the preview warning and adjust reprocess only if 5.5 needs it. Cite
  BR-BPP-PURCHASE-INVOICE-HEADER-018 and -056; drop -064. Verify: 5.5 passes.

## 6. Removal of Azure, confidence, thresholds and header discount

- [x] 6.1 Delete `BPP/azure/**` and `BPP/business-partner-portal-azure-sdk-isolation.spec.ts`; remove
  `@azure-rest/ai-document-intelligence` from `backend/package.json` and run `pnpm install` to update
  `pnpm-lock.yaml`; remove `AZURE_DOCUMENT_INTELLIGENCE_*` from
  `cliter/packages/business-partner-portal.yaml`. Verify: `git grep -n "ai-document-intelligence\|AZURE_DOCUMENT_INTELLIGENCE" -- backend cliter packages scripts` is empty outside archived changes.
- [x] 6.2 Seed: remove the three threshold entries, add `documentExtraction.model` = `claude-haiku-5-5`
  (test first in `business-partner-portal.seed.spec.ts`); remove the three enum members. Verify: seed
  spec passes and `git grep -n "discardThreshold\|doubtThreshold\|confidenceThreshold" -- backend/src` is empty.
- [x] 6.3 Remove every remaining reader/writer of `ocrConfidenceScore` and header `discountAmount` in
  hand-written backend code and i18n (`backend/src/i18n/`); line `discountPercent`/`discountAmount` stay
  at 0. Update the load-test stand-in `backend/test/load/business-partner-portal/simulated-invoice-ocr.service.ts`
  to the new result shape. Verify: `pnpm --filter aurora-back build` succeeds and the BPP unit suite
  passes (`pnpm --filter aurora-back test src/@app/business-partner-portal`).

## 7. End-to-end acceptance

- [x] 7.1 Write `backend/test/acceptance/business-partner-portal/purchase-invoice-doubtful-extraction.e2e-spec.ts`
  with the OCR and step 2 ports overridden by stubs: a doubtful extraction (totals off) → step 2
  reconciliation → `IN_REVIEW` + `DOUBTFUL_DOCUMENT` with the applied values and the reconciliation trace
  → accept review → `EXTRACTED`/`PROCESSING` with `doubtAcceptedAt` set; and a reprocess of a reconciled,
  not accepted invoice that returns to `IN_REVIEW` with no step 2 model call (stub call count 0). Run it
  with `DATABASE_SCHEMA=<schema>_sdd REDIS_DB=3 pnpm --filter aurora-back test:e2e test/acceptance/business-partner-portal/purchase-invoice-doubtful-extraction.e2e-spec.ts`.
  Verify: it passes; also rerun `purchase-invoice-review.e2e-spec.ts` and
  `purchase-invoice-header-state-machine.e2e-spec.ts` the same way.

## 8. Frontend

- [x] 8.1 Test first: `purchase-invoice-header/data-access/purchase-invoice-review.derive.spec.ts`
  cases for the latest `EXTRACTION_STEP_TWO_RECONCILED` trace selection and `DOUBT_REASON` warning
  extraction; a spec for the new `ui/purchase-invoice-doubt-panel.component.ts` (reasons listed, actions
  with operation and evidence, `INVALID_ARITHMETIC` marked, no actions without trace). Verify: they fail
  with `npx ng test --include='src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**/*.spec.ts' --watch=false`.
- [x] 8.2 Implement the derive functions, the presentational panel (Spartan `hlmCard`/`hlmAlert`, per
  `layout-design-system`) and its use in the form container while `DOUBTFUL_DOCUMENT` is held, replacing
  the `doubtful-field` alerts and the `DoubtfulField` i18n; add es/en keys for reason codes, action kinds
  and outcomes. Verify: 8.1 passes.
- [x] 8.3 Remove `ocrConfidenceScore` (supplier-document list, form, GraphQL) and header
  `discountAmount` (GraphQL documents, i18n) left after regen; add `doubtAcceptedAt` to the invoice
  fragment only if a component reads it. Verify: `pnpm --filter aurora-front build` succeeds and the
  BPP frontend specs pass.

## 9. Docs, rules, context and processes

- [x] 9.1 Update `cliter/business-partner-portal/CONTEXT.md` (step 1 with Claude, no Azure, doubt check,
  reconciliation, `doubtAcceptedAt`, keys) as present state only. Verify: `git grep -n -i azure cliter/business-partner-portal/CONTEXT.md` is empty.
- [x] 9.2 Run `pnpm br:validate:citations` and `pnpm br:validate`. Verify: no orphan citation to a
  removed function and no warning introduced by this change.

## 10. Packager mirror

- [x] 10.1 Run `pnpm br:generate`, then `node scripts/packager/publish.mjs`, and commit the regenerated
  `packages/cli/src/templates/**`. Verify: a second run leaves `git status --porcelain packages/cli/src/templates` empty and `pnpm test:packager` passes.

## 11. Verification gates

- [x] 11.1 SPEC CONFORMITY, fresh context, read-only verifier (Read/Grep/Glob plus scoped test runs,
  never editing): walk every requirement and scenario of the six delta specs and classify each as
  implemented, partial or missing with file:line and the covering test. Checked boxes are not evidence.
  Any partial or missing item returns to its group before 11.2.
- [x] 11.2 `/security-review` over the change's diff in fresh context (secrets/env: `ANTHROPIC_API_KEY`,
  removal of Azure variables; uploaded documents sent to an external API; key-value deletion migration).
  Fix confirmed findings before 11.3.
- [x] 11.3 `judgment-day` with two blind judges in fresh context, the orchestrator verifying every
  severe finding, fixes, one scoped re-judge; add `/code-review high` because the diff touches
  `packages/` (mirror). Judges check test quality: each new test must fail when its logic is broken.
- [ ] 11.4 Open the pull request to `main` as a DRAFT, after ticking every acceptance criterion of
  Backlog task T-392 with its evidence.

## 12. After archive

- [ ] 12.1 After `/opsx:archive`, run `/business-rules:promote` to derogate SD-014, SD-025, -023, -030,
  -061, -062, -064, -067 and create the new rules of the proposal; replace -067 with the new
  accept-review rule in `review-supplier-invoice` of `cliter/business-partner-portal/processes.yaml`;
  add the new ids as `@rule` tags on the functions that implement them; run `pnpm br:generate`,
  `pnpm br:validate` and `pnpm processes:validate`. Verify: all three exit 0.
