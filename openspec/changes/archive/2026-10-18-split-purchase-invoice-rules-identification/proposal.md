## Why

Backlog task **T-288**. Some invoices will carry a foreign tax id that a client-authored rule maps to a
national supplier through the rules-engine action `ASSOCIATE_TO_SUPPLIER`. Today that action lives in
the portal's only rules-engine entity, next to `DELETE`, `APPROVE`, `HOLD`, `FORWARD_PDF` and the
built-in `MOVE_TO_STATE`. Step 2 of extraction (T-276: a model that re-reads the fields of the
supplier's effective extraction profile) needs the DEFINITIVE supplier before it runs, and the
business rules need step 2's data. With one table there is no order that avoids evaluating the rules
twice, and the engine is cumulative (BR-AUTOMATION-RULES-ENGINE-001): a second pass would send
`FORWARD_PDF` twice and could `APPROVE` before the model read anything. Splitting supplier
identification into its own table, evaluated first, opens the slot T-276 needs. This change unblocks
T-276; T-277 depends on it through T-276. No model is introduced here.

## What Changes

- The portal registers a SECOND rules-engine entity, "purchase invoice supplier identification", with
  its own `entityType` (distinct from the invoice state machine's), NO `stateMachine` binding (so no
  `MOVE_TO_STATE`), and one action: `ASSOCIATE_TO_SUPPLIER`, with its behavior unchanged.
- The current invoice entity ("business" table) stops declaring `ASSOCIATE_TO_SUPPLIER`; it keeps
  `DELETE`, `APPROVE`, `HOLD`, `FORWARD_PDF` and `MOVE_TO_STATE`. **BREAKING** for any stored business
  rule that uses `ASSOCIATE_TO_SUPPLIER`: it is removed (there is no production data).
- Both tables offer the same invoice fields, supplier-master fields and `SUPPLIER_EXISTS`, declared
  once and shared; the business table keeps its other fields (`STATE`, the T-136 condition, custom
  fields).
- The identification pipeline becomes: resolve → identification rules → business rules → verdict →
  duplicate check → tax validation. An association made by an identification rule reaches the verdict
  as `ASSIGNED_BY_RULE`; a `DELETE` in the business rules still ends the pipeline.
- A manual save of an invoice (update by id and review save) evaluates both tables in the same order;
  the release of a blocked invoice keeps running the full identification, which evaluates each table
  once.
- A drizzle `--custom` migration deletes, from the business entity's catalog, the
  `ASSOCIATE_TO_SUPPLIER` action type together with every row that references it (decision-table
  cells and columns, rule actions). The registrar never deletes catalog rows, so without it the
  orphan action type stays selectable and any stored rule using it fails with
  `ACTION_TYPE_NOT_REGISTERED`.
- Documentation: `blueprint/business-partner-portal/CONTEXT.md` describes the two-table pipeline; the
  `catalyst-automation` skill documents that a BC may register several entities and only one carries
  `stateMachine`; the skill registry is regenerated.
- The `automation` engine and the admin panel are NOT modified: the panel lists entities from the
  catalog.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `business-partner-portal-purchase-invoice-identification`: adds the two rules-engine tables (their
  vocabulary and the cleanup of the business catalog) and their fixed order inside the pipeline,
  between resolve and verdict.
- `business-partner-portal-purchase-invoice-review`: the save re-evaluates the invoice in both tables,
  identification first, instead of in the single rules-engine table.

## Business rules affected

- `BR-BPP-PURCHASE-INVOICE-HEADER-016` — deroga: its single evaluation between resolve and verdict,
  with `ASSOCIATE_TO_SUPPLIER` among the actions of the one table, is replaced by the two-table order
  (resolution (a), decided by the owner in T-288).
- `BR-BPP-PURCHASE-INVOICE-HEADER-014` — mantiene: the verdict still treats a supplier assigned by a
  rule as resolved (`ASSIGNED_BY_RULE`); the assigning rule now belongs to the identification table.
- `BR-BPP-PURCHASE-INVOICE-HEADER-004` — mantiene: resolve still produces the outcome both evaluations
  follow.
- `BR-BPP-PURCHASE-INVOICE-HEADER-006` — mantiene: `ASSOCIATE_TO_SUPPLIER` still repeats the master
  copy with origin `RULES_ENGINE`.
- `BR-BPP-PURCHASE-INVOICE-HEADER-007` — mantiene: same entry points; cases 18 and 19 ("only the rules
  evaluation", "once") now read as the two-table evaluation, each table once.
- `BR-BPP-PURCHASE-INVOICE-HEADER-008` — mantiene: an association by rule still cancels the CIF
  mismatch.
- `BR-BPP-PURCHASE-INVOICE-HEADER-021` — mantiene: `DELETE` stays in the business table with its
  post-commit file removal.
- `BR-BPP-PURCHASE-INVOICE-HEADER-022` — mantiene: a deleted invoice writes no `RULE_ACTION` row.
- `BR-AUTOMATION-RULES-ENGINE-001` — mantiene: the cumulative evaluation is the reason for the split.
- `BR-AUTOMATION-RULES-ENGINE-005` — mantiene: an orphan action type fails with
  `ACTION_TYPE_NOT_REGISTERED`; the migration removes it.
- `BR-AUTOMATION-RULES-ENGINE-006` — mantiene: the registrar never deletes catalog rows.
- `BR-AUTOMATION-RULES-ENGINE-011` — mantiene: same; the cleanup is a migration, not the registrar.
- `BR-AUTOMATION-RULES-ENGINE-017` — mantiene: a rule only uses action types of its own entity, so
  `ASSOCIATE_TO_SUPPLIER` is only authorable in the identification table.
- `BR-AUTOMATION-RULES-ENGINE-014` — mantiene: priorities are per entity; the order BETWEEN the two
  tables is set by the portal, not by priority.

### Nuevas

- en `business-partner-portal/purchase-invoice-header` — Sustituye a BR-BPP-PURCHASE-INVOICE-HEADER-016: la factura se evalúa entre el resolver y el veredicto primero en la tabla de identificación de proveedor (solo `ASSOCIATE_TO_SUPPLIER`, sin máquina de estados) y después en la tabla de negocio, y cada guardado manual repite las dos evaluaciones en ese orden

## Harness rules applicable

- `HR-MODULES-001` COMPLY — the new registration and the shared field service are providers of the
  existing `business-partner-portal.module.ts`; no parallel module.
- `HR-CODEGEN-001` COMPLY — the generated `business-partner-portal.module.ts` is edited in place.
- `HR-BARRELS-004` COMPLY — new files import within their module by relative path and across modules
  through the barrels the sibling files already use; the leaf-path imports kept for the documented
  require cycle are existing ones, none is added across modules.
- `HR-BARRELS-002` COMPLY — the rules-engine ports are consumed from the `@bridges/automation`
  module barrel; no adapter is imported.
- `HR-FLOWS-001` COMPLY — no endpoint, controller or resolver is added.
- `HR-PERSISTENCE-001` COMPLY — no update delta is computed; `ASSOCIATE_TO_SUPPLIER` keeps writing
  through the update service as today.
- `HR-ACL-001` COMPLY — no `as unknown as` double cast.

## Impact

- Backend, `backend/src/@app/business-partner-portal/purchase-invoice-header/shared/services/`: the
  business registration (drops the action, shares its fields), a new identification registration, a
  shared field-declaration service, and the rules evaluation service (identification evaluation added,
  `isSupplierAssociated` moves to it); the edition service (manual save runs both tables).
- Backend, `backend/src/@app/business-partner-portal/shared/purchase-invoice-identification/`: the
  pipeline order and the types' comment on the seam.
- `backend/src/@api/business-partner-portal/business-partner-portal.module.ts`: two new providers.
- `backend/src/database/migrations/drizzle/`: one `--custom` migration (data only, no schema change).
- Docs: `blueprint/business-partner-portal/CONTEXT.md`, `backend/.claude/skills/catalyst-automation/SKILL.md`,
  `.claude/skills/REGISTRY.md`.
- No frontend, API, engine or dependency change. Client labels of the new entity's fields and action
  start from the declaration labels.
