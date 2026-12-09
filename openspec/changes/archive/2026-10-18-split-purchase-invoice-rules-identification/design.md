## Context

See proposal.md (Why) for the motivation. The current state that shapes the approach, verified in
the code:

- **Pipeline.** `business-partner-portal-purchase-invoice-identification.service.ts` `main()` runs
  resolve → rules evaluation (`:40`) → `if (isDeleted) return` (`:45`) → verdict with
  `ASSIGNED_BY_RULE` when `isSupplierAssociated` (`:47-51`) → duplicate check → tax validation. It is
  the only path of every identification entry point: extraction completion, manual transition to
  `EXTRACTED`, force-duplicate, master release listener, and the release of a blocked invoice by a
  manual save.
- **Manual save.** `business-partner-portal-purchase-invoice-header-edition.service.ts` `afterCommit()`
  calls the pipeline when the save releases a `BLOCKED_WITHOUT_SUPPLIER` invoice (`:253`) and the rules
  evaluation alone otherwise (`:258-259`). Update-by-id and the review save both go through it.
- **Rules evaluation.** `business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts`
  reads the invoice with its state (`:76-79`), evaluates the invoice entity type and records the
  trace in ONE transaction, skipping the recorder when a `DELETE` succeeded (`:83-102`), then runs the
  post-commit effects of business actions: stored-file deletion (`:120-122`), state-entered notice
  (`:124-132`), hold-release job (`:136-146`) and forwarded PDF (`:149-151`). It returns `isDeleted`
  (`:106`) and `isSupplierAssociated` (`:154`).
- **Registration.** `business-partner-portal-purchase-invoice-header-rules-engine.registration.ts`
  declares the action map (`:67-73`), `INVOICE_FIELDS` (`:95-151`), `SUPPLIER_MASTER_FIELDS`
  (`:153-178`), the fields (`:426-470`: invoice fields, `STATE`, `SUPPLIER_EXISTS`, master fields,
  the T-136 condition, custom fields read once at boot `:235-242`), the five actions with
  `ASSOCIATE_TO_SUPPLIER` at `:358-420` (its supplier options resolver at `:618-645`), and the
  persisted readers `persisted()` (`:577-583`) and `persistedSupplier()` (`:585-601`).
- **Engine.** The registrar keys every definition by `entityType` and only refuses a second
  registration of the SAME `entityType`
  (`backend/src/@bridges/automation/rules-engine/ports/automation-rules-engine-registrar.port.ts:8-13`);
  it never deletes catalog rows. An action type the catalog holds but the code no longer registers
  fails with `ACTION_TYPE_NOT_REGISTERED`
  (`backend/src/@app/automation/shared/functions/automation-rules-engine-run.function.ts:176-185`).
  The fact memo is cleared after each rule that ran an action (`:233`).
- **Catalog foreign keys.** `automation_rules_engine_definition_column.action_type_id` and
  `automation_rules_engine_action.action_type_id` reference `automation_rules_engine_action_type`
  with no `ON DELETE`, and `automation_rules_engine_definition_cell.column_id` references the column:
  deleting an action type requires deleting its cells, columns and rule actions first.
- **Admin panel.** Lists entities from the catalog with no hardcoded entity type
  (`frontend/src/app/domains/admin/apps/automation/rules-engine-definition/data-access/rules-engine-definition-panel.resolvers.ts:42-66`).
- No BC registers two rules-engine entities today; the fixture registers one.

## Goals / Non-Goals

**Goals:**

- Two rules-engine entities for the invoice, evaluated by the portal in a fixed order, each once per
  run, leaving a seam between them where T-276 will insert extraction step 2.
- One declaration of the shared fields, used by both entities.
- A clean business catalog after the move, safe on any development database.

**Non-Goals:**

- Any change to the `automation` engine, its ports or the admin panel.
- Extraction step 2 or any model call (T-276).
- Moving existing client rules between tables (no production data).
- A recorder change to tell the two tables apart in the trace.

## Decisions

### D1 — Two entities in a fixed order, ordered by the portal (owner)

The portal calls `evaluate(identificationEntityType)` and then `evaluate(invoiceEntityType)`; the
engine does not know the two entities are related. The registrar already allows several entity types
per process (it refuses only a duplicate), so the engine stays untouched. Priorities stay per entity
(BR-AUTOMATION-RULES-ENGINE-014); the order between tables is code, not configuration.

### D2 — Rejected alternatives (owner)

- **A rules-engine action "re-run the model".** The loop can be bounded (once per invoice), but the
  engine is cumulative (BR-AUTOMATION-RULES-ENGINE-001, -008): the second pass re-runs every matching
  action, so `FORWARD_PDF` mails twice and `APPROVE` can fire before the model read anything. Stopping
  a pass would need a framework change in the engine.
- **Step 2 before resolve (T-270's cut).** No supplier yet, so the supplier's extraction profile
  never applies.
- **Step 2 after the rules.** The actions run before step-2 data exists.
- **A CIF-correspondence data table inside resolve.** A bigger new module that duplicates what a rule
  already expresses.

### D3 — The identification entity has no state machine and its own entity type (owner)

No `stateMachine` binding, so no `MOVE_TO_STATE`: identification only decides the supplier. Its entity
type is `BusinessPartnerPortalPurchaseInvoiceSupplierIdentification`, distinct from the state
machine's `BusinessPartnerPortalPurchaseInvoiceHeader`: the `catalyst-automation` skill warns that two
consumers must never share a state-machine entity type, and the rules-engine `stateMachine` is
optional. The constant lives in the new registration file, next to its own action map
(`ASSOCIATE_TO_SUPPLIER`); the business action map drops that code.

### D4 — Every entry point evaluates both tables in the same order (owner)

The pipeline evaluates identification then business; the edition service's non-release branch does
the same two calls in the same order; the release branch keeps calling the pipeline, so each table
still runs once (BR-BPP-PURCHASE-INVOICE-HEADER-007 cases 18 and 19). No model anywhere.

### D5 — Cleanup by a `--custom` drizzle migration (owner)

The registrar never deletes rows (BR-AUTOMATION-RULES-ENGINE-006, -011), so dropping the action from
the business declaration would leave its row selectable and any stored rule using it failing with
`ACTION_TYPE_NOT_REGISTERED` (BR-AUTOMATION-RULES-ENGINE-005). `pnpm db:generate --name
remove-associate-to-supplier-from-invoice-business-rules --custom` creates the folder with a chained
`snapshot.json`; the `migration.sql` follows the shape of
`20261007201847_purge-rules-engine-legacy-rules` (header comment with the reason, children first,
`--> statement-breakpoint` between statements) and deletes, scoped to the action type whose `code` is
`ASSOCIATE_TO_SUPPLIER` AND whose entity has `entity_type = 'BusinessPartnerPortalPurchaseInvoiceHeader'`:

1. the cells of the decision-table columns of that action type;
2. those columns;
3. the rule actions of that action type;
4. the action type.

Each statement selects through that scope, so on a database without the row it deletes nothing
(idempotent, no-op when absent), and the identification entity's own row (different entity) is
never matched. Steps 1-2 go beyond the task's wording ("the action type and the rule actions that use
it"): the foreign keys of the decision-table columns make them necessary. A row left with no action
cell keeps its rule with its conditions and no actions, which matches and does nothing; priorities
are not renumbered because no row is deleted. Migrations run in `onModuleInit`, before the
`onApplicationBootstrap` registrations, so the identification entity is created on the same boot
after the cleanup.

### D6 — No frontend change (owner)

The admin panel reads entities, fields and action types from the catalog by entity id. The new
entity's labels start from the declaration labels until the client edits them.

### D7 — Documentation (owner)

A header comment in the new registration file (identification only, no state machine, evaluated
right after resolve and before the business table); the pipeline section of
`blueprint/business-partner-portal/CONTEXT.md` (both the identification section and the review `save`
paragraph, which today says "only the rules engine"); a note in
`backend/.claude/skills/catalyst-automation/SKILL.md` that a BC may register several entities, each
with its own entity type, and only one of them carries `stateMachine` (the example comment "same
string as the item's state machine entityType, if it has one" applies to that one); then regenerate
`.claude/skills/REGISTRY.md` with `catalyst-update-skill-registry`.

### D8 — Fields of the identification entity: invoice fields, supplier-master fields and `SUPPLIER_EXISTS`

These answer the identification question — what the invoice read (tax id, legal name, country,
amounts…) and what resolve found (`SUPPLIER_EXISTS` lets a rule associate only when there is no
supplier yet; the master fields let it re-map a supplier resolve did find). AC5 asks both tables to
share the invoice and supplier-master declarations, so this set is exactly the shared one.
Excluded, with no measured need behind them: `STATE` (the pipeline always identifies in
`EXTRACTED`, and reading state needs no binding but serves no identification rule), the T-136
supplier/legal-entity condition (a business check on an already chosen supplier), and custom fields
(a second boot read of the definitions for a vocabulary no identification rule asks for). Each can be
added later as one line in the identification declaration when a rule needs it.

### D9 — Shared fields in one injectable service of the same module

`INVOICE_FIELDS`, `SUPPLIER_MASTER_FIELDS`, `SUPPLIER_EXISTS` and the persisted readers move into
`business-partner-portal-purchase-invoice-header-rules-engine-fields.service.ts`, beside the
registrations in `purchase-invoice-header/shared/services/`. It exposes the shared field
declarations, `persisted()` (still used by `APPROVE`, `HOLD` and `ASSOCIATE_TO_SUPPLIER`) and
`persistedSupplier()`. A service rather than a pure-function file because the resolvers need the find
and get services through DI; keeping the readers there means neither registration re-implements
them. It is a service file inside an existing module following that module's pattern (no new
architectural artifact, `catalyst-project-structure`), registered in the existing module.
The supplier options resolver and the `ASSOCIATE_TO_SUPPLIER` handler move to the identification
registration unchanged.

### D10 — One evaluation service with two entry methods sharing one core

The existing rules evaluation service keeps `main()` for the business table (unchanged contract minus
`isSupplierAssociated`) and gains `identifySupplier()` for the identification table, returning
`{ result, isSupplierAssociated }`. Both use one private core: read the invoice, open the transaction,
`evaluate(entityType, …)`, record the trace with the same options (skipped after a succeeded
`DELETE`, which cannot happen in identification). The post-commit effects stay in `main()` only: they
react to business actions (`DELETE`, state moves, `HOLD`, `FORWARD_PDF`) that the identification
entity cannot produce. Rejected: generalising `main()` over `entityType` (identification would run a
second invoice read and four post-commit branches that can never fire, and the result type would mix
both tables' flags); a sibling service (it would duplicate the transaction-and-record core or need a
third shared piece). Each table commits in its own transaction: the identification commits before the
business evaluation starts, which is the seam T-276 needs (a model call must not hold a database
transaction open), and it keeps BR-…-016's guarantee per table (evaluation and its trace commit
together). The service's JSDoc and the pipeline's cite the new rule after promote; until then they
keep citing BR-BPP-PURCHASE-INVOICE-HEADER-016 (see tasks).

### D11 — `isSupplierAssociated` flows from the identification evaluation; `DELETE` still ends the pipeline

The pipeline reads `isSupplierAssociated` from `identifySupplier()`, then `isDeleted` from `main()`,
returns when `isDeleted`, and passes `ASSIGNED_BY_RULE` with `tinMismatch: null` to the verdict when
the identification associated (BR-BPP-PURCHASE-INVOICE-HEADER-014). The outcome type's comment on the
seam is updated to name the identification table.

### D12 — The trace recorder is reused unchanged

Identification actions are recorded as `RULE_ACTION` rows through the same recorder, in the
identification transaction, with the run's account. `detail` already carries `ruleId`, `ruleName`,
`priority` and `actionTypeCode`, and `ASSOCIATE_TO_SUPPLIER` now exists only in the identification
table, so the rows stay unambiguous. Priorities restart per entity, so two rows may show the same
priority; the trace order is the insertion order (`rowId`), which is the execution order across both
tables.

### D13 — Test strategy

TDD, runner `pnpm --filter aurora-back test src/@app/business-partner-portal/` (scoped to the spec file
during red/green). Specs: the shared fields service (moved field and reader tests), the identification
registration (entity type distinct from the state machine's, no `stateMachine`, exactly
`ASSOCIATE_TO_SUPPLIER`, shared fields, the moved association tests), the business registration
(exactly `DELETE`, `APPROVE`, `FORWARD_PDF`, `HOLD`, the shared fields plus its own), the evaluation
service (`identifySupplier()` evaluates the identification entity type and records in one
transaction with no post-commit effect; `main()` no longer reports association), the pipeline (order
by call sequence, `ASSIGNED_BY_RULE`, `DELETE` stops, account forwarded to both), the edition service
(non-release save calls identification then business; release calls neither directly). The migration
has no unit test: `pnpm db:check` proves no schema drift and its SQL is reviewed; its effect on a
database is seen at the next boot, which the user launches. DI is proven by the `AppModule` compile
probe (`backend/test/app.e2e-spec.ts`), launched by the user because it boots against the shared
database.

### Harness rules

`HR-MODULES-001` and `HR-CODEGEN-001`: the two providers are added to the generated
`business-partner-portal.module.ts` in place, no new module. `HR-BARRELS-004`: new files import
inside the module by relative path and across modules through the barrels the sibling registration
already uses (`@app/business-partner-portal/shared/index.js`, `@bridges/automation/rules-engine/index.js`);
the existing leaf-path imports kept for the require cycle documented in
`shared/purchase-invoice-extraction/index.ts` are not extended across modules. `HR-BARRELS-002`: only
port contracts from the `@bridges` module barrel.

## Risks / Trade-offs

- [The identification commit survives a failing business evaluation] → Accepted: each step of the
  pipeline already commits on its own (resolve does), and the association is a correct fact by
  itself; the business evaluation reruns at the next save or re-identification.
- [A client who wants an association conditioned on `STATE` or a custom field cannot author it] →
  One field added to the identification declaration when it is asked for (D8).
- [Labels edited by the client on the business fields are not copied to the identification fields]
  → Accepted (D6): different entities have different catalog rows; no production data yet.
- [Running the migration from a worktree applies it to the shared dev database at boot] → Known
  environment fact (`catalyst-schema-migrations`, gotcha 2); the SQL is idempotent and scoped.
- [A checkout still on the old business declaration that boots against the shared dev database
  after the migration ran re-creates `ASSOCIATE_TO_SUPPLIER` in the business catalog: the registrar
  creates every declared action type that is missing, and the migration never runs twice] →
  Accepted with no code (owner, 2026-10-18): dev databases only, no production data. The failure
  stays visible (a rule using it records `ACTION_TYPE_NOT_REGISTERED` in the trace); if the row
  reappears after the merge, rerun the four `DELETE` statements of the migration by hand.

## Migration Plan

Deploy is a normal boot: the migration runs in `onModuleInit` and removes the business action type
and its references; the registrations then create the identification entity, its fields and its
action type. Rollback: revert the code; the old business declaration recreates its
`ASSOCIATE_TO_SUPPLIER` action type at the next boot (found by code, created when missing), and the
identification entity's rows stay as unused catalog rows. Deleted business rule cells are not
restored (none exist in production).
