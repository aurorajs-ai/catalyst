## Context

See proposal.md (Why). Paths below are relative to the repo root. `BE` =
`backend/src/@app/business-partner-portal`, `PIH` =
`BE/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-`.

Measured state of the code (2026-10-23):

- **States.** 13 state codes in `PIH state-machine.registration.ts:38-52`; minimum states `RECEIVED`,
  `READY_TO_SEND`, `SENT_TO_SAP`, `SEND_ERROR`, `ARCHIVED` (l.74-111); the rest and every transition in
  `initialConfiguration` (l.112-201). Categories `ENTRY`, `REVIEW`, `WAITING`, `READY_TO_SEND`, `SENT`,
  `ERROR`, `ARCHIVED` (l.27-35) stay as they are.
- **Pipeline.** `BE/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.ts`:
  `main` runs resolve and the identification table, then (origin `IDENTIFICATION` only) the step 2
  decision and a pause that writes `EXTRACTION_STEP_TWO_REQUESTED` (l.78-104, 129-151). `resume`
  (l.116-127) reads that trace back with `readRecordedRequest` (l.197-229). Its only caller is the step 2
  worker (`BE/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.ts:147`).
  `runSecondHalf` (l.159-187) runs required fields → business table → verdict → duplicates → taxes.
- **Resolve.** Supplier case 1 assigns the PORTAL channel supplier whatever the CIF read and copies
  over `supplierTin` (`…identification-resolve.service.ts:144-163`). Legal-entity case 3 keeps the
  assigned legal entity and copies over `legalEntityTin` (l.253-266).
- **Moves.** `PIH state-mover.service.ts:70-120` reads the invoice outside its transaction, calls the
  transitioner with the stored `stateId`, writes `stateId` plus optional `invoiceChanges` in one
  transaction, and calls the state-entered service after commit. The transitioner adapter validates a
  `fromStateId` read before its transaction, with no row lock
  (`backend/src/@bridges/automation/state-machine/adapters/automation-state-machine-transitioner.adapter.ts:75-95`).
- **State entry effects.** `PIH state-entered.service.ts:57-92`: `EXTENSION_IN_PROGRESS` enqueues step 2
  (l.62), category `READY_TO_SEND` enqueues the send (l.69), `SEND_ERROR` sends `SAP_SEND_ERROR`
  (l.79), a `REVIEW`-category state sends `INVOICE_IN_REVIEW` except the states with their own notice
  (l.26-30).
- **Rules engine.** Business actions in `PIH rules-engine.registration.ts`: `DELETE`, `APPROVE`
  (l.146-173, moves to `READY_TO_SEND` from any state), `HOLD` (l.176-214), `FORWARD_PDF` (l.217), the
  `stateMachine` binding (l.237, 276-285) and the `STATE` field (l.247-253). The registrar registers
  `MOVE_TO_STATE` only when the declaration carries `stateMachine`
  (`backend/src/@bridges/automation/rules-engine/adapters/automation-rules-engine-registrar.adapter.ts:174-180`)
  and never deletes catalog rows; precedent purge:
  `backend/src/database/migrations/drizzle/20261018171544_remove-associate-to-supplier-from-invoice-business-rules/migration.sql`.
  Post-commit effects of the business evaluation (state entry, hold release, mail) live in
  `PIH rules-evaluation.service.ts:146-180`.
- **Save.** `PIH edition.service.ts:231-268`: `afterCommit` releases a `BLOCKED_WITHOUT_SUPPLIER`
  invoice (l.245-253) or evaluates both rules tables (l.256-258). Edit lock on categories `SENT` and
  `ARCHIVED` only (`BE/purchase-invoice-header/shared/functions/business-partner-portal-assert-purchase-invoice-header-is-editable.function.ts:5-8`).
- **Transition guards.** `BE/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.ts:58-91`
  refuses a manual move out of `DUPLICATE` and `HELD`; after a manual move into `EXTRACTED` it runs the
  identification (l.101-119).
- **Archive.** Failure keeps the invoice in the sent category with an `ARCHIVE_FAILED` trace
  (`BE/shared/purchase-invoice-archiving/business-partner-portal-purchase-invoice-archive.worker.ts:119-160`);
  the retry is the re-enqueue of the `SENT` invoices after a successful connection test
  (`BE/legal-entity/application/test-archive-connection/business-partner-portal-test-archive-connection-legal-entity.handler.ts:66-104`).
- **Cron precedent.** `BE/shared/mailbox-ingestion/business-partner-portal-mailbox-ingestion.scheduler.ts:19,62-78`
  (`@Cron` + `pg_try_advisory_xact_lock` with a reserved lock id).
- **Timestamps.** Every repository update stamps `updatedAt`
  (`packages/core-back/src/infrastructure/persistence/drizzle/repositories/drizzle-catalyst.repository.ts:853-867`).
- **Frontend.** `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/data-access/purchase-invoice-review.derive.ts:507-539`:
  locked categories `SENT`/`ARCHIVED`, the reprocess button only in `IN_REVIEW`, and `EXTRACTED` taken
  from the history (`extractedStateIdOf`).
- **Enum array precedent.** `blueprint/business-partner-portal/business-partner.aurora.yaml:50-66`
  (`type`, `varchar[]` with GIN). The framework validates no element of an array
  (`packages/core-back/src/modules/type-handlers/handlers/array.type-handler.ts`).

## Goals / Non-Goals

**Goals:**

- Separate position (state) and reason (issues) on the invoice, with each issue owned by one check.
- One place, `PROCESSING`, decides the exit from the checks; the business table runs last.
- No step reads the invoice trace to decide anything.
- Every stuck invoice ends visible in `ERROR` and reprocessable.
- Saving never runs the flow.

**Non-Goals:**

- No change in the `automation` BC (engine, ports, admin screens).
- No data migration of invoices or of an existing machine; no compatibility with the 13 old states.
- No new notice type and no new screen. One new permission: `businessPartnerPortal.purchaseInvoiceHeader.reprocess`
  (decision 20).
- No safety net for a missing configuration (no final `APPROVE` rule, a role not assigned): the
  timeout makes it visible.

## Decisions

Each decision below was taken by the owner on 2026-10-23 (T-314 notes and comments) unless marked
"design". The design ones are the mechanical consequence of an owner decision; none adds a
mechanism the task does not ask for.

1. **State and issues are two columns.** The state machine (automation) keeps the position; the new
   `issues` column (portal) keeps the reasons. An issue is always a reason, never a phase. Issues are
   invoice data and may drive the flow; only the trace never decides it.
   *Rejected:* more states per reason (the current 13): `IN_REVIEW` alone receives eight reasons and
   the invoice stores none.

2. **The trace is read-only.** `readRecordedRequest` and `resume` go away; `EXTRACTION_STEP_TWO_REQUESTED`
   stops being written. `PROCESSING` repeats identification on the current data instead.
   *Rejected:* keeping the outcome in the trace, or storing it in a column, because decision 3 makes
   the second identification produce the same outcome.

3. **A read value that disagrees with the master goes to review** (BR-BPP-PURCHASE-INVOICE-HEADER-004
   cases 1 and 10, -005 replaced). Resolve never assigns a mismatching channel supplier and never copies
   over a mismatching supplier or customer CIF, so it is idempotent. When the CIF read contradicts the
   channel supplier, the CIF is searched among the suppliers like in case 3 (decision 21). *Rejected:*
   trusting the channel.
   *Design:* a missing customer CIF keeps the assigned legal entity, copies nothing and reports
   `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`, as today; a missing supplier CIF never counts as a mismatch,
   as today (BR-BPP-PURCHASE-INVOICE-HEADER-008). A manual assignment and `ASSOCIATE_TO_SUPPLIER` still
   copy the master tin: they are a person's or a configured decision (BR-BPP-PURCHASE-INVOICE-HEADER-006),
   not a read value taken as true.

4. **Identification runs in `RECEIVED`, in the returns of decision 21 and in every `PROCESSING`.** The
   `RECEIVED` run (and the ones of the returns) only feeds the step 2 profile (`…extraction-profile.service.ts:68-97` needs the persisted `businessPartnerId`); it sets no
   issue and moves nothing. *Rejected:* "identify once per pass", which required carrying the outcome
   across the step 2 pause (decision 2). The cost of a model call on an invoice that later goes to review
   is accepted for a simpler, consistent flow.

5. **Only `PROCESSING` moves the invoice on the result of the checks.** Order: identification
   (resolve + identification table), required fields, verdict, duplicates, taxes; all run; then any
   issue → `IN_REVIEW` without the business table; no issue → business table.
   *Rejected (earlier comments):* deferring state actions inside the engine (changes `automation`
   semantics), and only adding a final step to `READY_TO_SEND` (does not fix `HOLD`/`APPROVE`).

6. **Atomic claim of `PROCESSING`.** The job opens a transaction, reads the invoice with
   `SELECT … FOR UPDATE`, and moves `EXTRACTED` → `PROCESSING` in that transaction only if the stored
   state is still `EXTRACTED`. *Design:* the state mover gains an optional expected from-state checked on
   a locked read inside its transaction; the claim and the timeout sweep use it. The automation port is
   not changed: the lock is on the portal row.

7. **The business table loses `MOVE_TO_STATE` and `STATE`; the portal adds `REVIEW`.** The registration
   stops declaring `stateMachine`, so the engine offers no free move that could skip the flow; `STATE`
   is pointless when the table runs only in `PROCESSING`. One custom migration purges both, like
   `20261018171544`. `REVIEW` sets `RULE_REVIEW` and moves `PROCESSING` → `IN_REVIEW` in the action
   savepoint. `APPROVE` checks the stored state is `PROCESSING` and fails otherwise (the machine alone
   would allow `BLOCKED` → `APPROVED`). `HOLD` sets `HELD` and moves to `BLOCKED`; the stop of the
   evaluation is the row's stop flag (configuration). The final "APPROVE with no conditions" is
   configuration. The `blueprint/iag7/CONTEXT.md:50` rule switches from `MOVE_TO_STATE IN_REVIEW` to
   `REVIEW`. *Design:* since issue ownership (rule 1) gives `RULE_REVIEW` to the business table,
   `PROCESSING` ignores `RULE_REVIEW` when it decides whether to skip the table, and clears it before
   evaluating; otherwise a `RULE_REVIEW` invoice could never leave review.

8. **`WITHOUT_SUPPLIER` and `DUPLICATED` live in `IN_REVIEW`; `BLOCKED` holds only `HELD`.**
   `IN_REVIEW` means "a person acts, editable"; `BLOCKED` means "the system waits a term, not editable".
   The SAP supplier listener releases `IN_REVIEW` invoices holding `WITHOUT_SUPPLIER` or
   `SUPPLIER_TIN_MISMATCH` through the shared routine of decision 21 (automatic edges to `EXTENDING`
   or `EXTRACTED`). With `DUPLICATED` the person chooses between two actions: **Reprocess** when they
   corrected the supplier invoice number or the supplier (the duplicate check runs again on the current
   data; if it still matches, the invoice returns to `IN_REVIEW` with `DUPLICATED` and the notice
   repeats: visible, accepted), or **Accept duplicate** (today's force-duplicate operation, own
   permission, `isDuplicateForced = true`, `IN_REVIEW` → `EXTRACTED`) when the invoice is correct as it
   is. So the `DUPLICATE` guard of the transition handler (l.58-75) is removed: the generic transition
   and the reprocess operation accept an invoice holding `DUPLICATED`. *Owner's reason:* SAP updates a
   duplicate invoice instead of rejecting it, so forcing a duplicate by mistake is serious; two buttons
   show the error and the options honestly, with no new column. *Rejected:* storing the detected
   duplicate key (`duplicateKey`) to tell a corrected invoice from an uncorrected one — too much
   mechanism. *Not covered on purpose (YAGNI):* an accepted duplicate edited later is not checked
   again, as today. The `HELD` guard becomes a `BLOCKED` guard, and release-hold remains the manual exit
   with its notice.

9. **`EXTRACTION_FAILED` is not an OCR failure.** The OCR runs before the invoice exists and its failure
   stays on the supplier document (`ERROR`, `OCR_FAILED`). `EXTRACTION_FAILED` covers a failed
   custom-field save or a failed `extracted` listener in `RECEIVED`.

10. **`ARCHIVE_FAILED` lives in `SENT`, not in `ERROR`.** From `ERROR` the exit would depend on the
    issue and a reprocess could send an invoice the ERP already holds. The sweep never watches `SENT`.

11. **Timeout sweep.** Hourly `@Cron`, `pg_try_advisory_xact_lock` with a new reserved id (added to the
    list in the mailbox scheduler comment), key `businessPartnerPortal.processing.timeoutMinutes`
    seeded with no value and read on every pass (no value → 60). It does not depend on Redis, a probable
    cause of a stuck invoice. *Design:* the age is `now − updatedAt`: in an `ENTRY` state only the flow
    writes the row (the invoice is not editable), and every write stamps `updatedAt`, so it is the time
    since the last flow step. *Rejected:* reading the automation history (a record, and outside the
    portal) or a new `stateEnteredAt` column (no need).

12. **Save only saves; edit lock by state.** `afterCommit` keeps reading the saved invoice and nothing
    else. Editable categories: `REVIEW` and `ERROR`; everything else answers 409 in the backend and is
    read-only on screen. *Rejected:* the earlier exception that let a save release a blocked invoice
    without the role check (comment 2026-10-23 07:11).

13. **Notices by issue.** *Design:* the review notice that used to depend on the state
    (`BLOCKED_WITHOUT_SUPPLIER`, `DUPLICATE` had their own) now depends on the issues, so recipients get
    the same notice as today: `WITHOUT_SUPPLIER` → `BLOCKED_WITHOUT_SUPPLIER`, `DUPLICATED` →
    `DUPLICATE_INVOICE`, `SUPPLIER_TIN_MISMATCH` → `SUPPLIER_TIN_MISMATCH`, otherwise
    `INVOICE_IN_REVIEW`; `ERROR` with `SEND_ERP_ERROR` → `SAP_SEND_ERROR`; `TIMEOUT` → none. Notice
    type names do not change.

14. **Minimum states.** *Design:* the minimum set keeps today's shape: the initial state plus the send
    cycle (`RECEIVED`, `APPROVED`, `SENT`, `ARCHIVED`, `ERROR`); the other five are in the initial
    configuration.

15. **`issues` column** — `blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml`, after
    `isDuplicateForced`:

    ```yaml
      - name: issues
        type: array
        arrayOptions:
          type: enum
          enumOptions:
            - SUPPLIER_TIN_MISMATCH
            - CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY
            - SEVERAL_SUPPLIERS
            - REQUIRED_FIELDS_MISSING
            - TAX_ERROR
            - DOUBTFUL_DOCUMENT
            - EXTRACTION_FAILED
            - EXTENDING_FAILED
            - RULE_REVIEW
            - WITHOUT_SUPPLIER
            - DUPLICATED
            - HELD
            - ARCHIVE_FAILED
            - TIMEOUT
            - SEND_ERP_ERROR
        index: index
        indexName: bpp_pur_inv_hdr_issues
        indexUsing: GIN
        nullable: false
        readOnly: true
        defaultValue: []
        description: |
          Reasons why the invoice is in its current state, one code per reason; the state (stateId)
          says where the invoice is, the issues say why. Each code belongs to one state: IN_REVIEW
          (SUPPLIER_TIN_MISMATCH, CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY, SEVERAL_SUPPLIERS,
          REQUIRED_FIELDS_MISSING, TAX_ERROR, DOUBTFUL_DOCUMENT, EXTRACTION_FAILED, EXTENDING_FAILED,
          RULE_REVIEW, WITHOUT_SUPPLIER, DUPLICATED), BLOCKED (HELD), SENT (ARCHIVE_FAILED) and ERROR
          (TIMEOUT, SEND_ERP_ERROR). Each check of the flow sets and clears its own codes;
          DOUBTFUL_DOCUMENT, EXTRACTION_FAILED and EXTENDING_FAILED are cleared only by a person with the
          manual transition to EXTRACTED (which also clears TIMEOUT and SEND_ERP_ERROR when it leaves
          ERROR) or, for EXTENDING_FAILED, with the manual repeat IN_REVIEW -> EXTENDING. readOnly: only the portal code writes it, with typed constants. Filter with
          { issues: { contains: [...] } }. Empty list by default.
    ```

    Values are written only by portal code with a typed constant; no runtime validation (no external
    input), per the owner. HR-ACL-001: no cast; HR-PERSISTENCE-001: the array is written whole.

16. **Test strategy.** TDD, red → green → refactor, per task. Backend unit specs beside each service
    (`pnpm --filter aurora-back test src/@app/business-partner-portal/`, scoped to the file under test).
    The two-claims test runs against Postgres (two transactions on the same row) in an e2e under
    `backend/test/acceptance/business-partner-portal/` (`npx vitest run --config ./vitest.config.e2e.ts
    <file>` from `backend/`; the owner launches it, it migrates the shared database). Frontend:
    `npx ng test --include='src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**/*.spec.ts' --watch=false`
    from `frontend/`. Generated files are not TDD'd.

17. **A step 2 discrepancy is invoice data, not an issue.** Step 2 writes the new column
    `stepTwoDiscrepancies` (the discrepant fields of its last run, `{ scope, origin, code, positionId }`,
    no values) in the transaction of its move to `EXTRACTED`. The business table's `DISCREPANCY_*` fields
    read it (`BE/purchase-invoice-header/shared/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.ts`
    keeps its matching rule, fed from the column instead of the in-memory reads). The client decides with
    rules: `REVIEW`, `HOLD` or nothing; without a rule a discrepancy is ignored, as today
    (BR-BPP-PURCHASE-INVOICE-HEADER-033 case 1). The manual transition to `EXTRACTED` empties the column
    in its transaction: a person reviewed (same meaning as BR-BPP-PURCHASE-INVOICE-HEADER-033 case 8).
    *Owner's reason:* when the OCR reads badly and the model well, discrepancies multiply; field-by-field
    rules let the client ignore them, since step 2 already writes the model value
    (BR-BPP-PURCHASE-INVOICE-HEADER-027, `REPLACED`). With an issue there would be no plan B.
    *Rejected:* a `DISCREPANCY` issue (every discrepant invoice to review); reading the
    `EXTRACTION_STEP_TWO_FIELDS_READ` trace (the trace never decides). For IAG7, the discrepancy rules of
    the critical fields are documented in `blueprint/iag7/CONTEXT.md`.

    *Design — column type:* `jsonb`, an array of objects, `nullable: false`, `readOnly: true`,
    `defaultValue: []` (the generator serializes an object/array default for json columns,
    `packages/cli/src/generator/domain/property-mappers.ts:145-149`), no index (it is read per invoice by
    the evaluation, never filtered). A `varchar[]` cannot hold the four parts of an entry, and a child
    table would be a new aggregate for a list that is replaced whole on every run. Per the catalyst-schema
    rule on jsonb arrays, it is a deliberate snapshot (category 2): the discrepancies of the last step 2
    run, never synchronized; a `positionId` whose position was deleted simply matches no position.

    ```yaml
      - name: stepTwoDiscrepancies
        type: jsonb
        nullable: false
        readOnly: true
        defaultValue: []
        description: |
          Fields the second extraction step read with a value different from the one step 1 read, as a
          list of { scope, origin, code, positionId } (positionId null for a header field), with no
          values: the values stay in the EXTRACTION_STEP_TWO_FIELDS_READ trace. Deliberate snapshot of
          the last step 2 run (category 2 of the jsonb rule): each run replaces the list, it is never
          synchronized with later edits, and the manual transition to EXTRACTED empties it because a
          person reviewed the invoice. The DISCREPANCY_* fields of the business rules table read it.
          readOnly: only the portal code writes it. Empty list by default and when step 2 did not run.
    ```

18. **`ERROR` has two manual exits, to `EXTRACTED` and to `EXTENDING`, both picked by the reprocess
    operation.** The routine of decision 21 identifies, decides step 2 again and moves to the one the
    decision asks for; it clears `TIMEOUT` and `SEND_ERP_ERROR` in the move, because the person who
    runs it attends to them, and reprocesses the whole invoice (no OCR; the model only when step 2 is
    needed). The edge to `EXTENDING` is reachable only through the reprocess: the generic transition
    keeps its guard that moving to `EXTENDING` needs `EXTENDING_FAILED`, which an `ERROR` invoice never
    holds. A send retry therefore runs the checks again before `APPROVED`. No
    `ERROR` → `APPROVED` edge, manual or automatic. *Rejected:* a second exit `ERROR` → `APPROVED`
    conditioned on the issue: issues may drive the flow, but that exit adds nothing measurable, and
    re-running the checks is safer because master data may change between the failure and the retry.


19. **A failed step 2 can be repeated: `IN_REVIEW` → `EXTENDING`, manual and role-gated.** The
    transition handler allows it only when the invoice holds `EXTENDING_FAILED` and refuses it with 409
    otherwise, with a guard in the transition handler that reads the issues. From the screen it is
    reached only through the reprocess operation (decision 20). It clears
    `EXTENDING_FAILED` in its own transaction; entering `EXTENDING` enqueues the step 2 job as usual,
    which ends in `EXTRACTED` or back in `IN_REVIEW` with `EXTENDING_FAILED`. *Owner's reason:* a
    transient model failure (rate limit, timeout, queue) must not force a person to fill by hand the
    fields the model was going to read. The issue condition exists because without it the model could
    be relaunched on any invoice under review. *Rejected:* the reprocess to `EXTRACTED` as the only exit
    (loses the model read) and an unconditioned edge (relaunches the model on any review).

20. **The detail offers Save plus three flow actions, and Reprocess is one backend operation.**
    Buttons: Save (existing, `IN_REVIEW`/`ERROR`); Reprocess (`IN_REVIEW`, `ERROR`); Accept duplicate
    (`IN_REVIEW` with `DUPLICATED`, the force-duplicate operation relabelled); Release hold (`BLOCKED`).
    Reprocess is a new `additionalApis` mutation and REST endpoint on `purchase-invoice-header`
    (`reprocess`, same shape as `force-duplicate` and `release-hold`, own permission
    `businessPartnerPortal.purchaseInvoiceHeader.reprocess` seeded in `BE/business-partner-portal.seed.ts`).
    It reads the stored invoice and runs, with the current account and the role check of the edge, one
    manual transition: `IN_REVIEW` with `EXTENDING_FAILED` → `EXTENDING`; otherwise → `EXTRACTED`; any
    other state → 409. The user never needs to know the flow: the decision lives only in the backend.
    The screen does not check roles: a refusal shows the translated backend error. Visibility is a pure
    function in `data-access/*.derive.ts`, testable without the component. *Rejected:* a separate
    "Repeat step 2" button and a "Save and reprocess" button (the user would have to know the flow);
    resolving the target state in the screen; checking roles in the screen (a second source of truth
    that drifts from the transition-role pivot).

21. **A supplier decided late re-decides step 2; the PORTAL mismatch searches the CIF.** The step 2
    profile reads the supplier rows only when the invoice has a supplier
    (`…extraction-profile.service.ts`), so a decision taken without supplier must be taken again once
    the supplier is stored. Three returns can change the supplier: the end of extraction, the supplier
    master release and the reprocess from review. They share ONE routine in the extraction folder
    (`…purchase-invoice-extraction-routing.service.ts`): identification (origin `IDENTIFICATION` in
    `RECEIVED`, `RE_IDENTIFICATION` in the others), step 2 decision, and a conditional move
    (`moveToIfIn` from the expected state, locked row) to `EXTENDING` when step 2 is needed and to
    `EXTRACTED` otherwise. The release (`IN_REVIEW` invoices holding `WITHOUT_SUPPLIER` or
    `SUPPLIER_TIN_MISMATCH` whose CIF read matches the new supplier) runs as the system and clears both
    issues in the move, so the machine gets the automatic edge `IN_REVIEW` → `EXTENDING`. The reprocess
    from `IN_REVIEW` without `EXTENDING_FAILED` runs it as the current account (manual edges, roles
    checked) and clears what a reprocess clears; from `ERROR` it does the same with the two manual exits
    of decision 18. The generic manual transition to `EXTRACTED` stays a literal move: the person
    chose that state. In resolve, a CIF read that contradicts the PORTAL channel supplier is searched
    with the same indexed query as case 3 (`tinKeys` overlap, type `SUPPLIER`), on every run: one match
    assigns it (and the copy overwrites nothing that disagrees, the tins match); none keeps
    `SUPPLIER_TIN_MISMATCH`; several keep it and the verdict adds `SEVERAL_SUPPLIERS`
    (`WITHOUT_SUPPLIER` never comes with the mismatch). *Owner's reason:* a CIF read that names
    another existing supplier is data the invoice itself carries; the channel only says who uploaded
    it. *Rejected:* copying the routine into the three callers.

### State machine

| State | Category | Automatic entry enqueues | Automatic exits | Manual exits |
| --- | --- | --- | --- | --- |
| `RECEIVED` (initial) | ENTRY | — (created by the extraction job, then completion runs) | `EXTENDING`, `EXTRACTED`, `IN_REVIEW`, `ERROR` | — |
| `EXTENDING` | ENTRY | step 2 job | `EXTRACTED`, `IN_REVIEW`, `ERROR` | — |
| `EXTRACTED` | ENTRY | processing job | `PROCESSING` | — |
| `PROCESSING` | ENTRY | — | `IN_REVIEW`, `BLOCKED`, `APPROVED`, `ERROR` | — |
| `IN_REVIEW` | REVIEW | notice by issue | `EXTRACTED` or `EXTENDING` (supplier master listener, by the step 2 decision) | through the reprocess operation: `EXTENDING` with `EXTENDING_FAILED`, `EXTENDING` or `EXTRACTED` by the step 2 decision otherwise; `EXTRACTED` by accept duplicate |
| `BLOCKED` | WAITING | hold release job (after the evaluation commits) | `APPROVED` (hold expiry) | `APPROVED` (release-hold only) |
| `APPROVED` | READY_TO_SEND | send job | `SENT`, `ERROR` | — |
| `SENT` | SENT | archive job (on the `sentToErp` event) | `ARCHIVED` | — |
| `ARCHIVED` | ARCHIVED | — | — | — |
| `ERROR` | ERROR | `SAP_SEND_ERROR` notice when `SEND_ERP_ERROR` | — | `EXTRACTED` or `EXTENDING` (reprocess operation, by the step 2 decision) |

No transition carries roles at seed time (BR-AUTOMATION-STATE-MACHINE-003); an administrator assigns
them.

### Issues

| Issue | Home state | Set by | Cleared by |
| --- | --- | --- | --- |
| `SUPPLIER_TIN_MISMATCH` | IN_REVIEW | verdict (PROCESSING) | verdict |
| `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY` | IN_REVIEW | verdict | verdict |
| `SEVERAL_SUPPLIERS` | IN_REVIEW | verdict | verdict |
| `WITHOUT_SUPPLIER` | IN_REVIEW | verdict | verdict |
| `REQUIRED_FIELDS_MISSING` | IN_REVIEW | required-fields check | same |
| `DUPLICATED` | IN_REVIEW | duplicate check | same (also when `isDuplicateForced`) |
| `TAX_ERROR` | IN_REVIEW | tax validation (unmatched, ambiguous, amount, total) | same |
| `RULE_REVIEW` | IN_REVIEW | business action `REVIEW` | next `PROCESSING`, before the business table |
| `DOUBTFUL_DOCUMENT` | IN_REVIEW | extraction completion | person, manual transition to `EXTRACTED` |
| `EXTRACTION_FAILED` | IN_REVIEW | extraction completion | person, manual transition to `EXTRACTED` |
| `EXTENDING_FAILED` | IN_REVIEW | step 2 (model, queue, rejected custom values) | person, manual transition `IN_REVIEW` → `EXTRACTED` or `IN_REVIEW` → `EXTENDING` |
| `HELD` | BLOCKED | business action `HOLD` | hold release |
| `ARCHIVE_FAILED` | SENT | archive job (exhausted / unrecoverable) | archive job success |
| `TIMEOUT` | ERROR | timeout sweep | the manual reprocess from `ERROR` (to `EXTRACTED` or `EXTENDING`) |
| `SEND_ERP_ERROR` | ERROR | send job, send enqueue | the manual reprocess from `ERROR` (to `EXTRACTED` or `EXTENDING`) |

### PROCESSING, step by step

1. Entering `EXTRACTED` (any path) → after commit, enqueue `process-<invoiceId>` (remove a finished job
   with the same id first, as the send producer does). An enqueue failure is logged.
2. Job: transaction → `SELECT … FOR UPDATE` on the invoice row → stored state ≠ `EXTRACTED` → end; else
   transition `EXTRACTED` → `PROCESSING` (automatic) and write `stateId`; commit.
3. Identification: resolve (copy and its trace in one transaction), then the identification table
   (its own transaction and `RULE_ACTION` trace).
4. Required-fields check → `REQUIRED_FIELDS_MISSING` present or absent (+ trace when present).
5. Verdict on the resolve outcome (`ASSIGNED_BY_RULE` after an association) → the four identification
   issues present or absent (+ the two record traces).
6. Duplicate check → `DUPLICATED` present or absent.
7. Tax validation → `taxId` writes and traces as today; `TAX_ERROR` present when any reason
   (`TAX_UNMATCHED` with `sendWithUnmatchedTaxes = false`, `TAX_AMBIGUOUS`, `TAX_AMOUNT_MISMATCH`,
   `TOTAL_AMOUNT_MISMATCH`), absent otherwise. Without a legal entity it cannot run and leaves
   `TAX_ERROR` as it is (the invoice already holds `CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY`).
8. New issues = current issues − the codes owned by steps 4-7 ∪ the codes found. `stepTwoDiscrepancies`
   is not touched: the business table reads it as it is.
9. Any issue other than `RULE_REVIEW` → move `PROCESSING` → `IN_REVIEW` writing the issues in the same
   transaction (mover `invoiceChanges`); after commit, notices by issue. End.
10. Otherwise write the issues without `RULE_REVIEW` and evaluate the business table (own transaction,
    trace as today). `REVIEW` → `RULE_REVIEW` + `IN_REVIEW`; `HOLD` → `HELD` + `BLOCKED`; `APPROVE` →
    `APPROVED` only from `PROCESSING`; `DELETE` → gone; `FORWARD_PDF` → mail after commit. After commit:
    state entry effects (send job for `APPROVED`, review notice, hold release schedule).
11. No rule moved it → it stays in `PROCESSING` and the sweep reports it.

### Timeout sweep

Hourly. Lock → read the key → (a) invoices in `RECEIVED`, `EXTENDING`, `PROCESSING` with
`updatedAt < now − timeout`: per invoice, one transaction with the locked read; still in that state →
move to `ERROR` leaving `TIMEOUT` as its only issue; (b) invoices in `EXTRACTED` with `updatedAt < now − timeout`:
enqueue the processing job again. Never `SENT` nor any other state.

### Frontend

- `isInvoiceEditable`: editable categories `REVIEW` and `ERROR`; every field read-only otherwise.
- Issues shown on the detail with i18n labels (`en`, `es`) per code.
- Flow actions (decision 20): one pure function in `data-access/purchase-invoice-review.derive.ts`
  returns the visible actions from the invoice (state code, issues); the detail component only consumes
  it (`frontend/.claude/skills/catalyst-data-layer/SKILL.md`, "consume, do not re-derive"). It replaces
  `canApproveAndReprocess`, and `extractedStateIdOf` is removed: the screen no longer needs any state id.
- The review fetcher calls the reprocess, force-duplicate and release-hold mutations
  (`businessPartnerPortalReprocessPurchaseInvoiceHeader`, generated from the YAML,
  `businessPartnerPortalForceDuplicatePurchaseInvoiceHeader`,
  `businessPartnerPortalReleaseHoldPurchaseInvoiceHeader`); its query adds `issues`.
- Buttons with Spartan Helm primitives (`frontend/.claude/skills/spartan/SKILL.md`); labels in the
  feature's `en`/`es` Transloco keys (`frontend/.claude/skills/transloco-i18n/SKILL.md`).

## Risks / Trade-offs

- [The `STATE` purge drops a condition column, which widens a rule that used it] → The only documented
  IAG7 rule uses `MOVE_TO_STATE`, not `STATE`; production has no data; the development machine is
  checked by hand after merge.
- [Batch mode of step 2 can wait longer than 60 minutes] → The operator raises
  `businessPartnerPortal.processing.timeoutMinutes` when batch mode is on; documented in
  `blueprint/business-partner-portal/CONTEXT.md`. No code path for it.
- [No final `APPROVE` rule configured] → invoices stay in `PROCESSING` and end in `ERROR` with `TIMEOUT`:
  visible and reprocessable, by owner decision.
- [Reprocessing a `DUPLICATED` invoice without correcting it repeats `DUPLICATE_INVOICE`] → visible and
  accepted by the owner (decision 8); Accept duplicate is the other choice.
- [The sweep and a slow `PROCESSING` job race on the same invoice] → both use the locked read; the
  later one finds another state and does nothing.
- [Regenerating `purchase-invoice-header` rewrites the BC-scope `seed.ts`, navigation and icons with no
  `.origin`] → revert every hunk that does not belong to the change (catalyst-cli skill).
- [The cross-BC relation filter `issues contains` relies on the array operators] → covered by the
  existing array precedent (`business-partner.type`).

## Migration Plan

1. Schema: `issues` (`DEFAULT '{}'`, GIN) and `stepTwoDiscrepancies` (`jsonb NOT NULL DEFAULT '[]'`)
   columns via `pnpm --filter aurora-back db:generate`.
2. Custom migration that purges only `MOVE_TO_STATE` and `STATE` from the business entity
   `BusinessPartnerPortalPurchaseInvoiceHeader` (children first: definition cells, definition columns,
   rule actions and rule conditions, then the action type and the field), no-op without rows. The
   `DISCREPANCY_*` fields are kept.
3. No invoice or machine data migration. After merge the owner adjusts the development machine by hand:
   new states and transitions (among them the automatic `IN_REVIEW` → `EXTENDING` and the manual `ERROR` → `EXTENDING`, with the
   roles of the manual edges), the old ones retired
   (AC #17).
4. Rollback: revert the PR; the purge is not reversible, and production has no data.
