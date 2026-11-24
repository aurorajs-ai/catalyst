## Context

See proposal.md (Why) and the delta specs for the contract. The current shape this design builds on
(paths under `backend/src/@app/business-partner-portal/` unless noted):

- **Business registration.** `purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts`:
  `onApplicationBootstrap` (`:117-124`) lists the active HEADER definitions once through
  `TOOLS_CUSTOM_FIELD_DEFINITION_READER` and calls `registerEntity` once per process. Fields
  (`:245-261`) are the shared `fieldsService.fields()`, `STATE`, the supplier/legal-entity condition
  and one field per header definition built by `customField` (`:271-319`) with the code
  `CF_<definitionId>` (`customFieldCode`, `:85`). The resolver reads `readByKey` with the run's
  options (`:280-281`). The identification registration shares `fieldsService.fields()` only.
- **Engine.** T-293 (archived `2026-10-20-add-rules-engine-line-fields-and-list-operators`) added
  `isLine` to the field declaration (`@bridges/automation/rules-engine/ports/automation-rules-engine-declaration.dto.ts:55`):
  a line resolver must return an array (else `LINE_FACT_NOT_A_LIST`), each condition holds when some
  position holds, an empty list never holds. The evaluator hands the resolver the `item` it received
  unchanged (`adapters/automation-rules-engine-evaluator.adapter.ts:40-58`). `MOVE_TO_STATE` to the
  current state is a no-op (`@app/automation/shared/services/automation-rules-engine-move-to-state.service.ts:53`).
- **Step 2.** The pure reconciliation sets `isDiscrepant` when the extracted and the step 2 values
  both exist and differ (`shared/extraction-step-two/business-partner-portal-reconcile-extraction-step-two.function.ts:276`).
  Its `entries` (`BusinessPartnerPortalExtractionStepTwoFieldRead`: scope, origin, code, positionId,
  positionNumber, …, isDiscrepant; one per header field, one per stored position for a line field)
  are written as `detail.fields` of the `EXTRACTION_STEP_TWO_FIELDS_READ` trace
  (`…-writer.service.ts:110`). The worker reconciles (`…step-two.worker.ts:118-124`), writes inside
  the move back to `EXTRACTED` and then calls `identificationService.resume(invoiceId)` (`:146`).
- **Pipeline.** `shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts`:
  `resume` (`:112-117`) runs `runSecondHalf` (`:147-173`), whose business evaluation is
  `rulesEvaluationService.main(evaluationOf(...))` (`:158-160`). `main` (`:77-103`) is the entry of
  every other pass: extraction completion (`IDENTIFICATION`), the transition handler, force-duplicate,
  the master release and the edition release (`RE_IDENTIFICATION`). The manual save re-evaluates
  through `rulesEvaluationService.main` directly
  (`purchase-invoice-header/shared/services/…-edition.service.ts:256-257`).
- **Evaluation.** `…-rules-evaluation.service.ts`: `evaluateAndRecord` (`:178-209`) reads the invoice
  as `before` and passes it as the engine item (`:192-196`).
- **Dictionary.** BR-BPP-EXTRACTION-FIELD-001: the dictionary is exactly the seeded FIXED rows
  (`extraction-field/shared/services/…-fixed-seed.data.ts`, 16 HEADER + 4 LINE) plus one CUSTOM row
  per active definition of the header and of the line. Rows are never created or deleted from the
  API or the panel (`blueprint/business-partner-portal/extraction-field.aurora.yaml:280`). The FIXED
  seeder and the CUSTOM reconciler are `OnApplicationBootstrap` providers of the same module as the
  registration (`@api/business-partner-portal/business-partner-portal.module.ts`), and the seeder
  documents that "one module's bootstrap hooks run together" (`…-fixed.seeder.ts:23-26`).
- **Codes.** `blueprint/automation/rules-engine-field.aurora.yaml` declares `code` as `varchar(64)` with
  the unique index `(entityId, code)`. A custom field key is `varchar(64)`, unique and immutable
  (`blueprint/tools/custom-field-definition.aurora.yaml:31-37`).
- **Review screen.** `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/features/purchase-invoice-header-detail.component.ts`
  (toolbar `:98-135`). The mutation document `transitionPurchaseInvoiceHeaderMutation` exists
  (`data-access/purchase-invoice-header.graphql.ts:389-401`) and no component calls it. Its payload is
  `{ id, toStateId }` (`@api/business-partner-portal/purchase-invoice-header/resolvers/business-partner-portal-transition-purchase-invoice-header.resolver.ts`,
  permission `businessPartnerPortal.purchaseInvoiceHeader.update`). The detail already loads
  `stateHistories { toState { id name color } }` for the timeline (`graphql.ts:252-276`).

## Goals / Non-Goals

**Goals:**

- The engine's vocabulary follows the dictionary with no hand-written list per field.
- "Is this the first evaluation after step 2" is declared by the caller that knows it, never inferred.
- No new persistent state: the discrepancy lifetime is a property of which call carries the reads.

**Non-Goals:**

- Publishing the FIXED line fields' values (`LINE_QUANTITY`, …): no acceptance criterion asks for
  them, only for their discrepancies.
- Publishing discrepancies or line fields in the supplier-identification table (evaluated before step 2).
- Hot reload of the vocabulary: a new dictionary field needs a restart, as header custom fields do
  today (BR-025 case 27).
- Cleaning the orphan `CF_<definitionId>` catalog rows (see Risks).
- Correlating two line conditions on the same position (T-293 non-goal).

## Decisions

### D1 — The field list is derived from the dictionary's sources, not read from its table

The registration builds the dictionary-derived fields from the FIXED seed constant
(`BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_FIXED_SEED`) plus `listActiveDefinitions(HEADER)` and
`listActiveDefinitions(POSITION)`, the same three sources the dictionary is built from
(BR-BPP-EXTRACTION-FIELD-001). By that rule, and because no API writes dictionary rows, the result is
the dictionary's content.

- Alternative: read the `extraction-field` table at boot. Rejected: the registration, the FIXED
  seeder and the CUSTOM reconciler are bootstrap hooks of the same Nest module and run concurrently
  (`…-fixed.seeder.ts:23-26`; NestJS calls one module's `onApplicationBootstrap` hooks together). On
  a first boot the table is still empty when the registration reads it, and a definition created
  while the app was down reaches the table during the same boot: both would silently register fewer
  fields until the next restart. Ordering the hooks would need new machinery for a list we can
  already compute.
- Consequence: a FIXED field added to the seed constant after an installation was seeded
  (BR-BPP-EXTRACTION-FIELD-003 case 6) is registered before its row arrives; its discrepancy is simply
  never raised until step 2 can read it. The reverse (a table row the constant does not have) cannot
  exist.
- The registration already reads `listActiveDefinitions(HEADER)`; it now also reads `POSITION` in the
  same `onApplicationBootstrap`, before the single `registerEntity`.

### D2 — Codes: key verbatim for custom fields, upper snake case for FIXED codes

A pure function module `purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.ts`
owns every dictionary-derived code:

| Field | Code |
| ----- | ---- |
| header custom value | `CF_<key>` |
| line custom value | `LINE_CF_<key>` |
| FIXED HEADER discrepancy | `DISCREPANCY_<UPPER_SNAKE(code)>` |
| FIXED LINE discrepancy | `DISCREPANCY_LINE_<UPPER_SNAKE(code)>` |
| CUSTOM HEADER discrepancy | `DISCREPANCY_CF_<key>` |
| CUSTOM LINE discrepancy | `DISCREPANCY_LINE_CF_<key>` |

`UPPER_SNAKE` inserts `_` before every upper-case letter of the camelCase Aurora name and upper-cases
the result (`supplierInvoiceNumber` → `SUPPLIER_INVOICE_NUMBER`, `supplierAddressLine1` →
`SUPPLIER_ADDRESS_LINE1`), which matches the existing scalar codes (`SUPPLIER_INVOICE_NUMBER`).
Custom keys are never transformed: upper-casing would merge `Locator` and `locator`, two distinct
immutable keys (BR-TOOLS-CUSTOM-FIELD-001). The longest code is `DISCREPANCY_LINE_CF_` (20) + a 64
key = 84, inside the new 128 limit (D7). The prefixes keep the families apart: a CUSTOM key equal to a
FIXED code (BR-BPP-EXTRACTION-FIELD-001 case 8) yields `DISCREPANCY_CF_x` next to `DISCREPANCY_X`.

- Alternative: keep `CF_<definitionId>`. Rejected by the owner: an id is unreadable in the rules
  screen; the 64-character overflow that motivated it disappears with D7.

### D3 — "First evaluation after step 2" is an explicit input from the resume

The step 2 reads travel as data, from the code that has them to the evaluation that needs them:

1. The worker passes `reconciliation.entries` to `identificationService.resume(invoiceId, stepTwoFieldReads)`
   (`…step-two.worker.ts:146`). It is the only caller of `resume`.
2. `resume` passes them to `runSecondHalf`, which passes them to
   `rulesEvaluationService.main({ invoiceId, handlerMeta, stepTwoFieldReads })`. `main()` of the
   pipeline, the edition service and every other caller pass nothing.
3. `rulesEvaluationService.main` builds the engine item as `{ ...before, stepTwoFieldReads: <reads> ?? null }`;
   `identifySupplier` is untouched. The business registration's item type becomes the shared item
   plus `stepTwoFieldReads: readonly BusinessPartnerPortalExtractionStepTwoFieldRead[] | null`.
4. Discrepancy resolvers read `item.stepTwoFieldReads`. Reading the in-memory item is correct here:
   no action can change a step 2 read, and the persisted-state rule of the engine skill applies only
   to facts an action can change.

- Alternative: a boolean `isFirstEvaluationAfterStepTwo` on the input, with the resolver reading the
  latest `EXTRACTION_STEP_TWO_FIELDS_READ` trace. Rejected: the flag still needs a trace read per
  evaluation, and the resolver would trust that the latest trace belongs to this run; passing the
  reads is one hop shorter and states exactly what the evaluation sees.
- Alternative: derive "first after step 2" from the traces (a `FIELDS_READ` newer than any
  `RULE_ACTION`). Rejected: inference over history (golden rule 1), and wrong when the run matched no
  rule and left no `RULE_ACTION`.
- Alternative: a persistent "reviewed" marker. Rejected (YAGNI): the lifetime falls out of who passes
  the reads.

Because `resume` runs the required-fields check first (`:152-156`), a missing required field ends the
pass in `IN_REVIEW` before any business evaluation (BR-BPP-PURCHASE-INVOICE-HEADER-029): the reads of
that run are never evaluated, and the reviewer's manual transition evaluates without them, which the
owner accepts as "the transition counts as the review".

### D4 — The discrepancy fact is one pure function over the reads

`purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.ts`:

- HEADER (scalar function): `true` when the read with the same `(scope, origin, code)` has
  `isDiscrepant`, else `false`, also when the reads are `null`.
- LINE (a second function, an `isLine` field): one boolean per position of the invoice, in
  `positionNumber` order: `true` for a position whose read (same `(LINE, origin, code)`, matched by
  `positionId`) has `isDiscrepant`, else `false`. The resolver reads the positions (same service and
  `RepositoryOptions` as `LINE_CF_<key>`), so the list has one entry per line even when the reads are
  `null`: all `false`. An invoice without positions gives `[]`.
- No discrepancy fact is ever `null`. Outside the first evaluation every header discrepancy is `false`
  and every line discrepancy is a list of `false`, so `DISCREPANCY_<field> EQUALS true` never holds.

Every discrepancy field is `OPTIONS` with exactly two options, code `true` (label `Yes`) and code
`false` (label `No`), and a rule reads `EQUALS true`: the engine's `EQUALS` compares the text form of
the fact (`true` → `"true"`). The engine applies a line field's operator per position and the
condition holds when any position holds, so `EQUALS true` on a line discrepancy means "some line is
discrepant" and `EQUALS false` means "some line is not discrepant" (per-line semantics, not "no line
is discrepant"). The earlier `true`/`null` scalar `TEXT` shape with `EXISTS`/`NOT_EXISTS` is replaced:
a scalar line discrepancy could not say which line and `null` hid the "no discrepancy" answer. A
`BOOLEAN` engine value type (instead of `OPTIONS` Yes/No) and a per-rule stop flag are deferred to
Backlog T-298 and T-299. The fact is `isDiscrepant` as
step 2 recorded it (BR-BPP-PURCHASE-INVOICE-HEADER-027), including a field whose value a person kept
(`KEPT_HUMAN_CORRECTION`): the rule author decides what a discrepancy means.

### D5 — A dictionary-fields service builds the dictionary-derived declarations

New `purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.ts`,
registered in the module providers beside the fields service (HR-MODULES-001). It receives the
header and line definitions and returns, in this order: `CF_<key>` fields (the current `customField`
logic moved out of the registration, code changed), `LINE_CF_<key>` line fields, then one discrepancy
field per FIXED seed row and per header and line definition. The registration keeps `STATE`, the
supplier/legal-entity condition and the actions, and appends this service's fields.

- `LINE_CF_<key>` resolver: the invoice positions through
  `BusinessPartnerPortalGetPurchaseInvoicePositionsService` (`where purchaseInvoiceHeaderId`, `order
  positionNumber asc`, the run's `repositoryOptions`), then `readByKey(POSITION, positionId, options)`
  per position, mapped per type exactly as the header (`NUMBER` → number, `SELECT` → active option
  code read once per resolve through `listActiveOptions(definition.id, options)`). This is the shape
  of `…-extraction-step-two-current-values.service.ts`.
- Labels (written only at creation, then the client's, BR-AUTOMATION-RULES-ENGINE-020): a custom value
  field keeps today's `translatedText(labelI18n, key)`; a line custom value appends ` (line)`; a
  discrepancy is `Discrepancy: <field label>` for a header field and `Discrepancy (line): <field label>`
  for a line field, where a FIXED field's label is its dictionary code.
- Imports: the FIXED seed constant and the invoice services by leaf path (the cycle note in
  `shared/purchase-invoice-extraction/index.ts`); the read type from
  `shared/extraction-step-two/business-partner-portal-extraction-step-two-reconciliation.types.ts` as
  a type-only import.
- Alternative: keep everything in the registration. Rejected: the file would mix the actions, the
  state binding and three families of generated fields; the service is unit-testable on its own.

### D6 — Rule catalog: derogate BR-025, add the discrepancy lifetime rule

BR-BPP-PURCHASE-INVOICE-HEADER-025 cases 23 and 25 become false (code and line fields), so it is
derogated by a successor that keeps its order and adds the vocabulary; derogation over exception
because the old statements are wrong, not narrower. The lifetime is a new rule extending BR-031 (the
resume). Code touched by this change cites the active ids it implements (`@rule
BR-BPP-PURCHASE-INVOICE-HEADER-025`, `-027`, `-029`, `-031`); the successor ids are cited once
`/business-rules:promote` assigns them.

### D7 — Field code length: YAML, regeneration, generated migration

- `blueprint/automation/rules-engine-field.aurora.yaml`: `code.maxLength` 64 → 128, description updated.
- `pnpm cli:build`, then `catalyst generate back module --name=automation/rules-engine-field --force`
  and `catalyst generate front module --name=automation/rules-engine-field --force`. Each `.origin` is
  reconciled per `catalyst-cli` (only the length hunks belong to this change); the BC-scope files
  (`automation.seed.ts`, `automation.navigation.ts`, `automation-icons.providers.ts`) are reverted
  unless the diff belongs here; the hand-added "Reglas" navigation entry and panel routes survive.
- `pnpm db:generate --name widen-rules-engine-field-code`: one `ALTER COLUMN … TYPE varchar(128)`.
  Postgres widens a `varchar` without rewriting the table or the `(entityId, code)` index. `pnpm db:check`
  exits 0.
- No validator change: nothing in `@bridges/automation/rules-engine/` checks the code length; a code
  over 128 fails at the insert, visibly, at boot.

### D8 — «Aprobar y reprocesar» on the review screen

- `data-access/purchase-invoice-review.derive.ts`: `canApproveAndReprocess(invoice)` (state code
  `IN_REVIEW`) and `extractedStateIdOf(invoice)`, the id of the `EXTRACTED` state taken from the
  invoice's own `stateHistories` (`toState.code === 'EXTRACTED'`), null when absent. The fragment's
  `stateHistories.toState` gains `code` inside its `#region customizations`.
- `data-access/purchase-invoice-review.fetcher.ts`: `transitionPurchaseInvoice(id, toStateId)` with
  `inject(Apollo).mutate` over `transitionPurchaseInvoiceHeaderMutation`, the shape of
  `savePurchaseInvoiceReview`.
- Detail component (`#region customizations`): the button in the read-only branch of the toolbar,
  shown when `canApproveAndReprocess` and an `EXTRACTED` id exist, disabled while running; on success
  re-read with `readPurchaseInvoiceForReview` (fallback to the mutation's answer when the re-read is
  empty) and `toast.success`; on error the global GraphQL error handler shows it. `rxjs finalize`
  resets the running flag (project convention), or `try/finally` around `firstValueFrom` as `onSave`
  does.
- i18n: `business-partner-portal.purchase-invoice-header.ApproveAndReprocess` («Aprobar y reprocesar» /
  "Approve and reprocess") and its success text in `frontend/public/i18n/business-partner-portal/{en,es}.json`.
- Every invoice reaches `EXTRACTED` before it can be in `IN_REVIEW` (RECEIVED's only exit is
  `EXTRACTED`, BR-015, and every configured edge into `IN_REVIEW` leaves `EXTRACTED`), so its own
  history holds the `EXTRACTED` state id of its machine.
- Alternatives for the target id: (a) query the automation states by code from the BPP screen —
  needs `automation.stateMachineState.get` on every reviewer role (assigned by hand) and couples the
  screen to another BC's API; (c) a new backend operation taking a state code — a new public surface
  the owner did not ask for. Both rejected: the history needs no new permission and no new API.

### D9 — Test strategy (TDD, red first)

| Layer | Spec file (co-located) | What |
| ----- | ---------------------- | ---- |
| Codes | `…-rules-engine-field-code.function.spec.ts` | the six families, `UPPER_SNAKE` of every FIXED seed code (incl. `supplierAddressLine1`), keys verbatim (`Locator` ≠ `locator`) |
| Facts | `…-discrepancy-fact.function.spec.ts` | header true/false; line one boolean per position matched by `positionId`; origin and scope disambiguate; `null` reads → `false` / all `false` |
| Dictionary fields | `…-rules-engine-dictionary-fields.service.spec.ts` | 20 FIXED + N custom discrepancy fields, all `OPTIONS` Yes/No, `isLine` on the line ones only, the line resolver reads the positions, `CF_<key>`, `LINE_CF_<key>` per type (TEXT/DATE/BOOLEAN/NUMBER/SELECT; none for MULTISELECT/ENCRYPTED), line resolver reads positions with the run's options and maps SELECT ids to codes, labels |
| Registration | `…-rules-engine.registration.spec.ts` | reads HEADER and POSITION definitions once, one `registerEntity` holding the dictionary fields; no field named after a definition id |
| Evaluation | `…-rules-evaluation.service.spec.ts` | `main` passes `stepTwoFieldReads` on the item when given and `null` otherwise; `identifySupplier` item unchanged |
| Pipeline | `…-identification.service.spec.ts`, `…-step-two.worker.spec.ts` | `resume` forwards the reads to the business evaluation only; `main` (every origin) forwards none; the worker passes `reconciliation.entries`; a required-field stop evaluates no business rule |
| Edition | `…-edition.service.spec.ts` | the save's business evaluation carries no reads |
| Front | `purchase-invoice-review.derive.spec.ts`, `purchase-invoice-review.fetcher.spec.ts`, `purchase-invoice-header-detail.component.spec.ts` | visibility by state and mode, `EXTRACTED` id from history, mutation variables, re-read and toast, error keeps the invoice |

Each test must fail when the logic it covers breaks (a resolver that ignores `isDiscrepant`, a
`resume` that drops the reads, a `main` that forwards them). Runners: backend
`pnpm --filter aurora-back test src/@app/business-partner-portal/<path>` scoped per file; frontend
`pnpm --filter aurora-front test --include=src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**/*.spec.ts --watch=false`.
CLI-generated files (`rules-engine-field` back and front) are not TDD'd.

## Risks / Trade-offs

- [Orphan `CF_<definitionId>` catalog rows after the code switch] → The registrar never deletes
  (BR-AUTOMATION-RULES-ENGINE-020); a stored rule on such a code reports `FIELD_NOT_REGISTERED`
  (BR-005). There is no production data; dev databases keep the rows. No cleanup migration until
  someone trips over it.
- [A definition label of more than 108 characters] → `Discrepancy (line): ` + label can exceed the
  128-character field label, and the insert fails the boot, visibly. No label that long exists; no
  guard.
- [A dictionary field added at runtime is invisible until restart] → Accepted by the owner, as for
  header custom fields today.
- [`LINE_CF_<key>` reads one value-store call per position per field] → One read set per field per
  run (facts are memoised until an action runs); invoices have tens of lines. Optimise when measured.
- [Booting this worktree applies the widening migration to the shared dev database] → Known
  environment fact (`catalyst-schema-migrations`, gotcha 2); widening is backward compatible.
- [T-280 / T-281 regenerate `purchase-invoice-header` (front included)] → The button, the fragment
  field and the fetcher live in `#region customizations` or hand-written files; the overlapping PR
  reconciles its `.origin` against them.

## Migration Plan

Deploy: the widening migration runs at boot (or `pnpm db:migrate`) before the registration; the
registration then creates the `CF_<key>`, `LINE_CF_<key>` and `DISCREPANCY_*` rows. Existing rules on
`CF_<definitionId>` codes must be re-authored on the new codes (none in production).

Rollback: redeploy the previous code; the wider column is harmless to it. The new catalog rows stay
(the registrar never deletes) and report `FIELD_NOT_REGISTERED` if a rule uses them.

## Open Questions

- None. D8 (the target state id comes from the invoice's own state history) was settled by the
  orchestrator: a technical choice with no new permission or API surface.
