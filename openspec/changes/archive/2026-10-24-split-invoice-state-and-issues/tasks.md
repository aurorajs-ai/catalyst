Paths: `BE` = `backend/src/@app/business-partner-portal`, `PIH` =
`BE/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-`.
Backend runner: `pnpm --filter aurora-back test <file>` (scoped to the file under test). Frontend
runner: `npx ng test --include='<glob>' --watch=false` from `frontend/`. Every implementation task
keeps the `@rule` JSDoc of the rules it leaves active, and removes the citation of each rule it
derogates; the new rules get their identifiers from `/business-rules:promote` and are cited in task
5.6, because citing an identifier that does not exist yet is an orphan citation.

## 1. Model: states, issues, transitions, purge

Covers AC #1, #2, #9, #17 (preparation).

- [x] 1.1 Write the failing spec of the state machine registration
  (`PIH state-machine.registration.spec.ts`): exactly the 10 states with their categories, the minimum
  set `RECEIVED`/`APPROVED`/`SENT`/`ARCHIVED`/`ERROR`, `RECEIVED` initial, and exactly the transitions
  of the lifecycle spec (automatic and manual), none with roles; `ERROR` has only the manual exit to
  `EXTRACTED` and no edge reaches `APPROVED` from `ERROR`. Verify it fails.
- [x] 1.2 Rewrite `PIH state-machine.registration.ts` with the 10 states and their transitions; remove
  the 13 old codes from the `STATE` constant. Verify 1.1 passes. Then let `tsc` (`pnpm --filter
  aurora-back exec tsc --noEmit`) list every file that still names an old code; that list is the
  checklist of stage 2.
- [x] 1.3 Add the `issues` and `stepTwoDiscrepancies` properties to
  `blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml` exactly as in design.md decisions
  15 and 17 (after `isDuplicateForced`), and the `additionalApis` entry
  `business-partner-portal/purchase-invoice-header/reprocess` (`resolverType: mutation`,
  `httpMethod: post`, next to `force-duplicate`), following `.claude/skills/catalyst-schema/SKILL.md`. Verify the YAML loads (`node packages/cli/bin/run.js
  generate back module --name=business-partner-portal/purchase-invoice-header --force` in 1.4 does not
  fail on load).
- [x] 1.4 Regenerate with the catalyst CLI (`pnpm cli:build`, then back and front
  `generate … module --name=business-partner-portal/purchase-invoice-header --force`). Reconcile each
  `.origin` file one by one (`catalyst origin diff <path>`), keeping only the hunks of `issues`, `stepTwoDiscrepancies` and the `reprocess` scaffolds;
  revert the BC-scope `seed.ts`, navigation and icons hunks that do not belong to the change. Verify
  `catalyst origin list` is empty and `git diff` shows both columns in the DTOs, field schema,
  Drizzle schema and GraphQL, with `readOnly` (absent from create/update inputs), and the generated
  `reprocess` handler, resolver, controller and GraphQL mutation.
- [x] 1.5 Generate the schema migration (`pnpm --filter aurora-back db:generate`): the `varchar[]`
  column `issues NOT NULL DEFAULT '{}'` with the GIN index `bpp_pur_inv_hdr_issues`, and the column
  `step_two_discrepancies jsonb NOT NULL DEFAULT '[]'`. Verify the SQL holds only that.
- [x] 1.6 Add the typed constant of the 15 issue codes with their home state
  (`BE/purchase-invoice-header/shared/`), typed from the generated enum of `@api/graphql`. Write its spec
  first (each code maps to exactly one of `IN_REVIEW`, `BLOCKED`, `SENT`, `ERROR`; `HELD` is the only
  `BLOCKED` one). Verify the spec passes.
- [x] 1.7 Write the custom migration (`pnpm --filter aurora-back db:generate --custom`) that purges
  `MOVE_TO_STATE` and the `STATE` field from the business entity `BusinessPartnerPortalPurchaseInvoiceHeader`:
  definition cells, definition columns, rule actions and rule conditions first, then the action type
  and the field; scoped to that entity; no-op without rows; modeled on
  `20261018171544_remove-associate-to-supplier-from-invoice-business-rules`. It purges only those two:
  the `DISCREPANCY_*` fields stay. Verify by reading the SQL against the
  automation table schemas and by `pnpm --filter aurora-back db:check`.

## 2. Flow: extraction, step 2, PROCESSING, checks, approval, hold, send, archive, timeout

Covers AC #3, #4, #5, #6, #7, #8, #9, #10, #11, #12, #13.

- [x] 2.1 Write the failing resolve specs (`…identification-resolve.service.spec.ts`): a PORTAL
  invoice whose read CIF does not match the channel supplier is not assigned, keeps its CIF and reports
  the mismatch; a missing read CIF or a master without tin assigns; legal-entity case 3 keeps the
  assigned one, copies nothing and reports the CIF read; a second run on the same data returns the same
  outcome and writes nothing (no update, no trace).
- [x] 2.2 Implement the resolve change in `…identification-resolve.service.ts` (cases 1 and 3), citing
  the rule that replaces BR-BPP-PURCHASE-INVOICE-HEADER-004. Verify 2.1 passes.
- [x] 2.3 Write the failing verdict specs (`…identification-verdict.service.spec.ts`): the outcome
  sets and clears `WITHOUT_SUPPLIER`, `SEVERAL_SUPPLIERS`, `SUPPLIER_TIN_MISMATCH`,
  `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`; `ASSIGNED_BY_RULE` sets none; the verdict never moves the
  invoice nor sends a notice; the two record traces are still written.
- [x] 2.4 Rewrite the verdict to return the identification issues instead of moving
  (replaces BR-BPP-PURCHASE-INVOICE-HEADER-014 and -008). Verify 2.3 passes.
- [x] 2.5 Write the failing specs of the required-fields check, the duplicate check and the tax
  validation: each returns its issue present or absent, never moves the invoice, and no longer checks
  the state (`EXTRACTED` guard removed); the duplicate check clears with `isDuplicateForced`; the tax
  validation without legal entity changes nothing.
- [x] 2.6 Implement 2.5 in `BE/shared/extraction-step-two/business-partner-portal-required-extraction-fields.service.ts`,
  `…purchase-invoice-duplicate.service.ts` and
  `BE/shared/purchase-invoice-tax-validation/` (replace -029, -009, -019). Verify 2.5 passes.
- [x] 2.7 Write the failing extraction-completion specs (`…extraction-completion.service.spec.ts`):
  doubtful → `RECEIVED` → `IN_REVIEW` with `DOUBTFUL_DOCUMENT`; failed save or listener → `IN_REVIEW`
  with `EXTRACTION_FAILED`; otherwise identification with origin `IDENTIFICATION` (no issue, no move by
  its result), then the step 2 decision → `EXTENDING` or `EXTRACTED`; nothing writes
  `EXTRACTION_STEP_TWO_REQUESTED`.
- [x] 2.8 Implement 2.7: completion calls resolve + identification table + step 2 decision and moves
  once; reduce `…identification.service.ts` to the identification used by `RECEIVED` and `PROCESSING`,
  deleting `resume`, `readRecordedRequest`, `pauseForStepTwo` and `runSecondHalf` (replaces -015, -007,
  -026). Verify 2.7 passes and `grep -r "readRecordedRequest\|\.resume(" BE` is empty.
- [x] 2.9 Write the failing step 2 specs (worker and writer): the job acts only in `EXTENDING`; success
  writes its values, replaces `stepTwoDiscrepancies` with the discrepant `{ scope, origin, code,
  positionId }` entries (no values; empty list when none) and moves to `EXTRACTED`, all in one
  transaction, setting no issue; exhausted, unrecoverable, enqueue failure and rejected custom values →
  `IN_REVIEW` with `EXTENDING_FAILED` and the `EXTRACTION_HANDLER_ERROR` trace; no resume call. The
  discrepancy fact specs: `DISCREPANCY_*` header and line fields resolve from the persisted column
  through the evaluation's options (an entry → `true`, the line list one boolean per position), never
  from the trace.
- [x] 2.10 Implement 2.9 in `BE/shared/extraction-step-two/` (worker, writer, producer), in
  `BE/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.ts`
  (fed from the column) and in `PIH rules-engine-dictionary-fields.service.ts` /
  `PIH rules-evaluation.service.ts` (no `stepTwoFieldReads`) (replaces -027, -028, -031, -033). Verify 2.9 passes.
- [x] 2.11 Write the failing processing specs: the claim moves `EXTRACTED` → `PROCESSING` only when the
  locked read still sees `EXTRACTED`; every check runs in order; issues = current − owned ∪ found; any
  issue other than `RULE_REVIEW` → `IN_REVIEW` with the issues in the move's transaction and no business
  evaluation; no issue → `RULE_REVIEW` cleared and business table evaluated. Add the AC #10 cases: a
  duplicate, a tax error and a missing supplier never reach `APPROVED` nor `BLOCKED` with a rule that
  approves or holds.
- [x] 2.12 Implement the processing job: producer (`process-<invoiceId>`, finished job removed first),
  BullMQ worker, the expected-from-state locked read in `PIH state-mover.service.ts`, and the entry of
  `EXTRACTED` in `PIH state-entered.service.ts`; register worker and producer in
  `backend/src/@api/business-partner-portal/business-partner-portal.module.ts` (HR-MODULES-001). Verify
  2.11 passes.
- [ ] 2.13 Write the failing e2e under `backend/test/acceptance/business-partner-portal/` with two
  simultaneous claims of the same `EXTRACTED` invoice (two transactions against Postgres): exactly one
  moves it to `PROCESSING`. Ask the owner to run it (it migrates the shared database). Verify it passes
  after 2.12.
- [x] 2.14 Write the failing business-table specs (`PIH rules-engine.registration.spec.ts`,
  `PIH rules-evaluation.service.spec.ts`): no `stateMachine` binding, no `STATE` field; `REVIEW` sets
  `RULE_REVIEW` and moves to `IN_REVIEW`; `HOLD` sets `HELD` and moves to `BLOCKED`; `APPROVE` fails
  from any state but `PROCESSING`; `HOLD` then `APPROVE` ends in `BLOCKED` with the `APPROVE` traced as
  failed; `REVIEW` then `APPROVE` ends in `IN_REVIEW`.
- [x] 2.15 Implement 2.14 in `PIH rules-engine.registration.ts` and `PIH rules-evaluation.service.ts`
  (replaces -034). Verify 2.14 passes.
- [x] 2.16 Write the failing specs of the transitions out of `IN_REVIEW`/`ERROR` and of the guards: the
  manual transition to `EXTRACTED` clears `DOUBTFUL_DOCUMENT`, `EXTRACTION_FAILED` and
  `EXTENDING_FAILED`, empties `stepTwoDiscrepancies`, and clears `TIMEOUT` and `SEND_ERP_ERROR` when it
  leaves `ERROR`, all in its transaction, and runs no check; the automatic one clears nothing; `ERROR`
  has no exit but `EXTRACTED`; the generic transition accepts an invoice holding `DUPLICATED` (no 409; the
  `DUPLICATE` guard is removed); the `BLOCKED` guard remains; force-duplicate sets
  `isDuplicateForced` and moves `IN_REVIEW` → `EXTRACTED`.
- [x] 2.17 Implement 2.16 in the transition and force-duplicate handlers. Verify 2.16 passes.
- [x] 2.18 Write the failing specs of the step 2 repeat in the transition handler: `IN_REVIEW` →
  `EXTENDING` (manual, role-gated) runs only when the invoice holds `EXTENDING_FAILED`, clears it in the
  transaction of the move and changes no other issue; without the issue it answers 409 before writing
  (a guard in the transition handler that reads the issues); entering `EXTENDING` enqueues the step 2 job.
- [x] 2.19 Implement 2.18 in the transition handler (where the removed `DUPLICATE` guard was) and declare
  the manual edge `IN_REVIEW` → `EXTENDING` in `PIH state-machine.registration.ts` (its spec, 1.1,
  already lists it). Verify 2.18 passes.
- [x] 2.20 Write the failing specs of the reprocess operation handler (read
  `backend/.claude/skills/catalyst-handler-composer/SKILL.md` and
  `backend/.claude/skills/catalyst-backend-testing/SKILL.md` first): an `IN_REVIEW` invoice holding
  `EXTENDING_FAILED` → manual transition to `EXTENDING`; any other `IN_REVIEW` invoice, and an `ERROR`
  invoice → manual transition to `EXTRACTED`; any other state → 409 before writing; the transition runs
  with the current account (role check of the edge, never automatic); the resolver and the controller
  carry `@Auth('businessPartnerPortal.purchaseInvoiceHeader.reprocess')`.
- [x] 2.21 Implement 2.20 in the generated `reprocess` handler, resolver and controller (reusing the
  transition handler for the move), and add the permission `businessPartnerPortal.purchaseInvoiceHeader.reprocess`
  to `BE/business-partner-portal.seed.ts` next to `forceDuplicate`. Verify 2.20 passes.
- [x] 2.22 Write the failing specs of the hold release (`PIH hold-releaser.service.spec.ts`, worker):
  `BLOCKED` → `APPROVED` clears `HELD` in the same transaction and sends `HOLD_RELEASED`; a release of an
  invoice no longer in `BLOCKED` does nothing. Implement in the hold releaser. Verify it passes.
- [x] 2.23 Write the failing specs of the supplier master listener
  (`…business-partner-released.listener.spec.ts`): only `IN_REVIEW` invoices holding `WITHOUT_SUPPLIER`
  with a matching CIF move to `EXTRACTED` (automatic), nothing else runs, issues untouched. Implement.
  Verify it passes.
- [x] 2.24 Write the failing state-entered specs: `EXTENDING` enqueues step 2, `EXTRACTED` enqueues
  processing, `APPROVED` (category `READY_TO_SEND`) enqueues the send; `IN_REVIEW` notifies by issue
  (`WITHOUT_SUPPLIER` → `BLOCKED_WITHOUT_SUPPLIER`, `DUPLICATED` → `DUPLICATE_INVOICE`,
  `SUPPLIER_TIN_MISMATCH` → `SUPPLIER_TIN_MISMATCH`, otherwise `INVOICE_IN_REVIEW`); `ERROR` with
  `SEND_ERP_ERROR` → `SAP_SEND_ERROR`, with `TIMEOUT` → none. Implement in `PIH state-entered.service.ts`.
  Verify it passes.
- [x] 2.25 Write the failing send and archive specs: confirmed send → `SENT`; rejection, exhausted
  attempts or enqueue failure → `ERROR` with `SEND_ERP_ERROR`; archive exhausted → stays `SENT` with
  `ARCHIVE_FAILED`; archive success → `ARCHIVED` clearing `ARCHIVE_FAILED`. Implement in
  `BE/shared/purchase-invoice-sending/` and `BE/shared/purchase-invoice-archiving/` (replaces -035, -036,
  -037). Verify it passes.
- [x] 2.26 Write the failing timeout sweep specs: advisory lock not acquired → nothing; key read on each
  pass, no value → 60; `RECEIVED`/`EXTENDING`/`PROCESSING` older than the timeout → `ERROR` with
  `TIMEOUT` after a locked re-read; `EXTRACTED` older than the timeout → processing re-enqueued; `SENT`
  and other states untouched.
- [x] 2.27 Implement the sweep (`BE/shared/` scheduler, hourly `@Cron`, new reserved lock id added to
  the list in the mailbox scheduler comment) and seed the key `businessPartnerPortal.processing.timeoutMinutes`
  with no value (`BusinessPartnerKeysEnum` and `keyValues` in `BE/business-partner-portal.seed.ts`);
  register the scheduler in the BC module. Verify 2.26 passes.
- [x] 2.28 Run the whole BC suite (`pnpm --filter aurora-back test src/@app/business-partner-portal/`)
  and update the e2e specs that name old states
  (`backend/test/acceptance/business-partner-portal/purchase-invoice-header-state-machine.e2e-spec.ts`,
  `purchase-invoice-trace.e2e-spec.ts`, `purchase-invoice-review.e2e-spec.ts`). Verify the unit suite is
  green and `grep -rE "EXTENSION_IN_PROGRESS|BLOCKED_WITHOUT_SUPPLIER|READY_TO_SEND|SENT_TO_SAP|SEND_ERROR|PENDING_APPROVAL|EXTENSION_FAILED" backend/src backend/test`
  only finds notice-type names and the category `READY_TO_SEND`.
- [x] 2.29 PORTAL mismatch searches the CIF (design decision 21). Failing specs first
  (`…identification-resolve.service.spec.ts`, `…identification-verdict.service.spec.ts`): a CIF read
  that contradicts the channel supplier is searched among the suppliers; one match is assigned and
  copied, none keeps `TIN_MISMATCH`, several report `SEVERAL` with the mismatch; the verdict sets
  `SUPPLIER_TIN_MISMATCH` and `SEVERAL_SUPPLIERS` together and never `WITHOUT_SUPPLIER`. Implement in
  the resolve service (one shared supplier search with case 3). Verify they pass.
- [x] 2.30 Shared routine "identify, decide step 2, move" (`BE/shared/purchase-invoice-extraction/…-extraction-routing.service.ts`)
  and the mover support for it (`moveToIfIn` with invoice changes, issue changes and an optional
  account for a manual move). Specs first (routing service spec, mover spec). Completion calls it
  from `RECEIVED` (completion spec adapted). Verify they pass.
- [x] 2.31 Supplier master listener: IN_REVIEW invoices holding `WITHOUT_SUPPLIER` or
  `SUPPLIER_TIN_MISMATCH` whose CIF matches go through the routine as the system and clear both
  issues in the move; add the automatic edge `IN_REVIEW` → `EXTENDING` to the machine registration
  (its spec and the e2e edge list first). Verify they pass.
- [x] 2.32 Reprocess from `IN_REVIEW` without `EXTENDING_FAILED` goes through the routine as the
  current account with the reprocess changes (409 if the locked row left `IN_REVIEW`); with
  `EXTENDING_FAILED` it is unchanged (task 2.34 moves `ERROR` to the routine). The generic transition stays a literal move.
  Specs first. Register the routine in the module. Verify they pass.
- [x] 2.33 Re-run the whole BC suite, `tsc` over the portal, `@config` and `@bridges`, `prettier` on
  the changed files and `openspec validate split-invoice-state-and-issues --strict`.
- [x] 2.34 Reprocess from `ERROR` re-decides step 2 too: manual edge `ERROR` → `EXTENDING` in the
  machine registration (spec and e2e edge list first), the reprocess handler sends `ERROR` through
  the routine from `ERROR` with the reprocess changes, and the generic transition keeps refusing
  `EXTENDING` without `EXTENDING_FAILED` (regression spec for an `ERROR` invoice). Verify they pass.

## 3. Save and screen

Covers AC #14, #15.

- [x] 3.1 Write the failing edition specs (`PIH edition.service.spec.ts`, editable guard spec): a save
  stores the data and the manual-assignment copy only, with no state change, no issue change, no rules
  evaluation; the guard answers 409 in every category except `REVIEW` and `ERROR`.
- [x] 3.2 Implement 3.1 in `PIH edition.service.ts` (`afterCommit` only re-reads) and
  `business-partner-portal-assert-purchase-invoice-header-is-editable.function.ts` (editable categories
  `REVIEW`, `ERROR`). Verify 3.1 passes.
- [x] 3.3 Write the failing derive specs (`purchase-invoice-review.derive.spec.ts`): editable only in
  `REVIEW`/`ERROR`; the flow-actions function returns, per state and issues, exactly the table of the
  review spec: Reprocess in `IN_REVIEW` and `ERROR`, Accept duplicate only in `IN_REVIEW` with
  `DUPLICATED`, Release hold in `BLOCKED`, nothing in the other states.
- [x] 3.4 Implement 3.3 in `purchase-invoice-review.derive.ts`: `isInvoiceEditable` and the flow-actions
  function replacing `canApproveAndReprocess`; remove `extractedStateIdOf`. Verify 3.3 passes.
- [x] 3.5 Write the failing fetcher and detail component specs (read
  `frontend/.claude/skills/catalyst-data-layer/SKILL.md`, `frontend/.claude/skills/spartan/SKILL.md`,
  `frontend/.claude/skills/transloco-i18n/SKILL.md` first): Reprocess calls the reprocess mutation with
  only the invoice id, Accept duplicate calls force-duplicate, Release hold calls release-hold; a
  refusal keeps the invoice and shows the error; every button disabled while an action runs; on success
  the invoice is read again; the issues render with their labels.
- [x] 3.6 Implement 3.5: the reprocess, force-duplicate and release-hold mutations in the review
  fetcher, `issues` in the review query, the three buttons next to Save and the issues on the detail,
  with Spartan Helm primitives and `en`/`es` keys per button and per issue code (the `Issues.*` keys
  the generator seeded in `es.json` are English: translate them). Verify 3.5 passes.

## 4. Documentation

Covers AC #16.

- [x] 4.1 Update `blueprint/business-partner-portal/CONTEXT.md` (states, issues, order of the checks,
  save rule, timeout key and the batch-mode note) and `blueprint/iag7/CONTEXT.md` (rule 1 uses `REVIEW`
  instead of `MOVE_TO_STATE IN_REVIEW`; the final `APPROVE` rule with no conditions; the discrepancy
  rules on `DISCREPANCY_*` that IAG7 must configure in its business table for its critical fields,
  since a discrepancy no rule uses is ignored). Present state
  only. Verify no old state code remains (`grep`).
- [x] 4.2 Update the IAG7 PRD (`.backlog/docs/iag7/PRD_Portal_Proveedores_IAG7.md`, states table and
  flow) with the 10 states, the issues and the order. Verify by reading the states table.

## 5. Verification and closing

- [x] 5.1 SPEC CONFORMITY, in fresh context, by a read-only verifier (Read/Grep/Glob, Bash only for
  scoped tests): walk every requirement and scenario of the five delta specs and classify each as
  implemented, partial or missing with file:line and the covering test. Any partial or missing item
  goes back to implementation before 5.2.
- [x] 5.2 Security review (`/security-review` over the change's diff, fresh context, not the
  implementer): the change adds raw SQL (`SELECT … FOR UPDATE`, the advisory lock and the purge
  migration) and a new public endpoint, `reprocess`, with its own permission. Fix confirmed findings before 5.3.
- [x] 5.3 Final verification with `judgment-day` (two blind judges, orchestrator-verified findings, one
  scoped re-judge), in fresh context, judging test quality ("would this test fail if the logic broke?").
- [ ] 5.4 Tick every acceptance criterion of T-314 with its evidence before opening the PR.
- [ ] 5.5 After merge (owner, AC #17): adjust the invoice machine of the development database by hand
  (new states and transitions, old ones retired, roles on the manual edges); no data migration in code.
  The purge removes the one `MOVE_TO_STATE` action stored in the development database (measured
  2026-10-23); give its rule the `REVIEW` action by hand.
- [ ] 5.6 After `/opsx:archive`, run `/business-rules:promote` to apply the derogations and create the
  new rules declared in proposal.md, fill their bodies, add their `@rule` citations to the functions
  that implement them (the services named in stage 2 and 3), and run `pnpm br:generate && pnpm br:validate`.
