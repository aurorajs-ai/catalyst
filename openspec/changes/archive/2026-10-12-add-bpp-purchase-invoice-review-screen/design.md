## Context

See proposal.md (Why) for motivation and the delta specs for the behavior. Current state that
shapes the approach, measured on this branch:

- `businessPartnerPortalValidatePurchaseInvoiceTaxes`
  (`backend/src/@app/business-partner-portal/shared/purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-rules.function.ts:160`)
  is pure and already implements rule 2 (row amount, BR-BPP-PURCHASE-INVOICE-HEADER-011) and rule 3
  (sums, -012); `business-partner-portal-round-amount.function.ts:6` rounds half away from zero. The
  folder has no barrel: consumers import by leaf file.
- The update-by-id handler
  (`.../purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.handler.ts`)
  holds the behavior the save must share: read with `state.category` (:79-89) and edit lock (:99),
  OUTGOING payment-method check (:102-107), `Obj.diffAtomic` delta (:117), master-data copy only on a
  changed non-null id (:119-155), one transaction for row + copy traces + custom-field values
  (:169-184), and after commit either the BLOCKED_WITHOUT_SUPPLIER release + full identification or
  the rules evaluation alone (:195-215), returning the saved invoice if a rule deleted it (:217).
- The extraction writes header, positions, position taxes and breakdown in ONE transaction through
  the leaf create SERVICES of the three child modules
  (`.../shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-create-from-extraction.service.ts:68-112`);
  the T-147 mapper already returns `{ header, positions[{ position, taxes }], taxBreakdowns[] }` in
  Aurora field names.
- CLI capability (`packages/cli/src/generator/utils/path-allowed.ts`,
  `generator/domain/excluded-operations.ts`): a plain `create` in `excludedOperations` removes the
  `@app` create services too; `updateById` / `deleteById` have no `@api`/`@app` pattern entry, so
  excluding them only reaches the `ui` layer. The `@api` by-id controllers/resolvers and the create
  DTO are removed with `excludedFiles`, which also drops their SDL mutations. Precedent:
  `blueprint/automation/rules-engine-rule.aurora.yaml:132-154`.
- The frontend GraphQL codegen validates every `*.graphql.ts` document against the backend SDL
  (`frontend/codegen.ts`), so the generated child modules' documents must lose the removed
  mutations or `pnpm front:graphql:types` fails.
- The header read does not sign the nested `supplierDocument.file.url`; only the supplier-document
  find-by-id signs it (BR-BPP-SUPPLIER-DOCUMENT-004). `au-pdf-viewer` takes one input `src`, fetches
  it once and has no outputs.
- `au-custom-field-capture-form` has no `*.stories.ts`; its only consumers are generated forms (the
  header form at `purchase-invoice-header-form.component.ts:641-697` is the usage to lift).

## Goals / Non-Goals

**Goals:**

- One backend derivation, consumed by preview and save, so a previewed invoice is stored exactly as
  shown.
- One implementation of lock + payment check + master copy + post-commit re-evaluation, shared by
  update-by-id and save.
- A single API write path for lines, line taxes and breakdown.

**Non-Goals:**

- Creating an invoice without a document (future need; nothing is built for it).
- Editing quantity, unit price, product code, currency or the total (derived, never typed).
- Editing `meta` keys (only if T-166 activates the fallback plan).
- The owner's optional suggestion of a dialog with the supplier master form; the screen offers a
  link that opens the supplier record in a new tab.
- Re-running the tax validation or moving the invoice back to `EXTRACTED` on save (owner D5; PRD
  line 192 deliberately not followed).
- An extra backend check that the chosen supplier belongs to the legal entity (owner D9: the filter
  fixes it at the source).
- Moving an invoice to `SENT_TO_SAP` (F12 not built); tests reach the lock through a fixture
  transition.

## Decisions

### D1 — Derivation: one pure function over the existing tax rules (owner D1)

`businessPartnerPortalDerivePurchaseInvoiceReview(input)` in
`backend/src/@app/business-partner-portal/purchase-invoice-header/shared/functions/` (one consuming
module → module `shared/functions`, two-barrel rule, `catalyst-project-structure`). No I/O. It:

1. Resolves each line tax: a catalog tax (by `taxId`) takes the catalog percentage; a stored row
   without `taxId` (unmatched read) keeps its stored percentage and label. Amount =
   `round(positionTotal × round(percentage) / 100)`.
2. Groups line taxes into breakdown rows by key: `taxId`, or `UNMATCHED:<percentage>` for a row
   without one. Base = Σ `positionTotal` of the lines carrying it.
3. Row amount: automatic → `round(base × pct / 100)`; manual → the payload amount of that key, else
   the stored breakdown amount of the same key, else `round(base × pct / 100)`.
4. `subtotal = Σ positionTotal` of the lines that carry NO tax of category `PASS_THROUGH`; the
   breakdown row of a `PASS_THROUGH` tax has amount = its base (both modes) and adds to the total
   (BR-012, PRD F6: base + IVA − retenciones + suplidos = total); `taxAmount = Σ contribution` (withholding categories subtract,
   same contribution rule as rule 3); `totalAmount = subtotal + taxAmount` (owner decision 2026-10-12: the OCR total cannot be trusted, so the
   total is derived and stored; the read total only lives in `extractedData.header.totalAmount`).
5. Warnings (`TOTAL_AMOUNT_MISMATCH` compares the derived total with the read total of the snapshot; no
   snapshot, no read total, no warning; never the stored total): calls `businessPartnerPortalValidatePurchaseInvoiceTaxes` with the derived rows and
   maps its traces (`TAX_AMOUNT_MISMATCH`, `TOTAL_AMOUNT_MISMATCH`, `TAX_UNMATCHED`,
   `TAX_AMBIGUOUS`) to warnings; its `matches` are ignored (the save stores no automatic match).
6. TIN verdict (owner D10): `businessPartnerPortalTinsMatch` over the read tins and the master tins
   handed in by the caller.
7. Unassigned read rows (owner decision, invoice NOVOTEL: lines read WITHOUT taxes and one read row
   with only an amount, which vanished in edit mode because the breakdown is derived from the line
   taxes). The input carries `readBreakdowns[] { taxId, label, percentage, base, amount }`; the
   output lists apart, as `unassignedReadTaxBreakdowns[] { label, percentage, base, amount }`, every
   read row no derived row explains. A read row is explained when a derived row has the same catalog
   `taxId`, else the same percentage (both rounded as step 1 rounds), else — only for a read row
   without percentage — a derived amount equal to the read one within `rowAmountTolerance`. The
   criteria run in that order over the whole list and each derived row explains at most one read
   row. Any unassigned row adds ONE invoice-level warning with the new code
   `UNASSIGNED_READ_TAX_BREAKDOWN` (`detail.count`), non-blocking. These rows are in no total and the
   save ignores them: the stored breakdown is the derived one and `extractedData` keeps the read
   figure.

Reused, not copied: the tax-rules function and the round function (imported by leaf). Alternative
rejected: computing in the frontend `derive.ts` — it would duplicate the arithmetic and drift from
the backend (owner decision). `@rule BR-BPP-PURCHASE-INVOICE-HEADER-011`, `-012`, `-003` and the new
derivation rule are cited in its JSDoc.

### D2 — Context loader shared by preview and save

`BusinessPartnerPortalPurchaseInvoiceReviewContextService` (module `shared/services/`, leaf
imports) reads, for one invoice: the invoice with `state.category`, its legal entity (tolerances,
region, country, tin), the active purchase catalog of the country through
`BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER` (HR-BARRELS-002: port barrel), the stored position
taxes and breakdown rows, the selected supplier's master tin, `extractedData`, and — only when the
snapshot is absent — the latest `SUPPLIER_TIN_MISMATCH` trace (`readTin`). It takes the payload's
`legalEntityId` (the invoice's own when the payload has none) to resolve the legal entity, so an
invoice without one gets catalog, tolerances and supplier filter as soon as one is selected, and the
`WITHOUT_LEGAL_ENTITY` verdict follows the payload. It returns the input of D1. The read-tin fallback order is: `extractedData.header` → trace `readTin` → the invoice
`supplierTin` while `businessPartnerId` is null → no verdict. It also returns `readBreakdowns` for
step 7 of D1: `extractedData.taxBreakdowns` when the invoice has a snapshot (even an empty one: the
pipeline read nothing), else the stored breakdown rows as loaded.

### D3 — Two `additionalApis` on the header (HR-FLOWS-001, HR-MODULES-001)

```yaml
additionalApis:
  - path: business-partner-portal/purchase-invoice-header/preview
    resolverType: query
    httpMethod: post
  - path: business-partner-portal/purchase-invoice-header/save
    resolverType: mutation
    httpMethod: post
```

The CLI scaffolds handler, resolver and controller; one handler per operation, transports parse
only (`catalyst-handler-composer`). `@Auth`: preview `businessPartnerPortal.purchaseInvoiceHeader.get`,
save `businessPartnerPortal.purchaseInvoiceHeader.update`; save forwards `@CurrentAccount()`. The
inputs are hand-written in the module GraphQL file (as the rules-engine save):

- `BusinessPartnerPortalSavePurchaseInvoiceHeaderInput`: `id`, `businessPartnerId`,
  `supplierInvoiceNumber`, `invoiceDate`, `registrationDate`, `dueDate`, `paymentMethodId`,
  `fiscalPositionId`, `notes`, `hasManualTaxAmounts`, `legalEntityId`, `isSupplierSelected` (true when the selector
  emitted a selection during this edit), `isLegalEntitySelected` (same for the legal-entity selector), `customFieldValues`, `positions[]`
  (`id`, `description`, `positionTotal`, `taxes[] { id, taxId }`, `customFieldValues`) and
  `taxBreakdownAmounts[] { key, amount }`. No amount, percentage, supplier/legal-entity copy field,
  `extractedData` or total is accepted.
- Preview input (carries `legalEntityId`; no selection flags): the same minus custom fields and the non-amount header texts. Output type
  `BusinessPartnerPortalPurchaseInvoiceHeaderPreview` with the D1 result (derived line taxes,
  breakdown rows with `key`, `unassignedReadTaxBreakdowns`, subtotal, taxAmount, derived total, warnings, TIN verdict). The warning `code` reuses the trace event type enum, extended with
  `UNASSIGNED_READ_TAX_BREAKDOWN` (declared in the trace YAML; it is never written as a trace row).

Validation: field lengths and types come from the header and position FieldSchemas (no hand-written
length checks); violations reject before the first write (400).

### D4 — Save = shared edition service + pure write plan + executor

- **Edition service** extracted from the update-by-id handler into
  `purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.ts`:
  `loadEditable` (read with category + `businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable`),
  `prepare` (OUTGOING check, `Obj.diffAtomic` — HR-PERSISTENCE-001 —, master copy via
  `BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService` when the id changed to a non-null
  value OR the caller passes `isSupplierSelected` (only the save does; owner decision recorded as a
  new case of BR-006, not a derogation); the same holds for the legal-entity copy with
  `isLegalEntitySelected` (owner decision 2026-10-11)), `persist(tx)` (row, copy traces,
  header custom-field values) and `afterCommit` (BLOCKED release + identification, or rules
  evaluation alone; `isDeleted`). The update-by-id handler becomes a thin caller; its existing specs
  are the regression net and must stay green unchanged.
- **Write plan**: pure `businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan(stored, derived)`
  returns creates/updates/deletes for positions (with `positionNumber` = array index + 1), position
  taxes and breakdown rows (matched by key; matched rows keep id and label). Same shape as
  `automationRulesEngineBuildWritePlan` (precedent of a save that is a full replacement with
  client-generated ids).
- **Save handler**: `loadEditable` → context (D2) → derive (D1) → plan → ONE `db.transaction`:
  edition `persist` (header delta + derived `subtotal`, `taxAmount`, `totalAmount`, `hasManualTaxAmounts`), plan
  executor through the leaf create/update/delete-by-id SERVICES of the three child modules with
  `txMeta`, position custom-field values through
  `BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueService` (deleted lines lose theirs)
  → commit → edition `afterCommit` → return the invoice. Leaf imports are deliberate (require cycle
  documented in `shared/purchase-invoice-extraction/index.ts`; HR-BARRELS-004 informational).
- Alternative rejected: calling the update-by-id handler from the save — it would open its own
  transaction and re-evaluate rules before the children are written.

### D5 — YAML changes (HR-CODEGEN-001)

- `purchase-invoice-header.aurora.yaml`: `hasManualTaxAmounts` (boolean, not null, default false;
  description says the extraction sets it true); `extractedData` (jsonb, nullable, `readOnly: true`
  so no generic input carries it — deliberate-snapshot category of `catalyst-schema`, description
  states writer, shape and that it is not synced); the two `additionalApis`;
  `excludedOperations` + `{ operation: create, layers: [ui] }` (retires `/new` and the "New"
  button, owner D8; the header create API stays).
- Each child YAML (owner D6, corrected mechanics): `{ operation: create, layers: [api, ui] }`,
  plain `updateById` and `deleteById` (ui layer), and `excludedFiles` for
  `src/@api/business-partner-portal/<module>/dto/business-partner-portal-create-<module>.dto.ts`
  and the by-id update/delete controllers and resolvers. The `@app` create/update/delete services
  stay (extraction, tax validation and save use them).
- Regenerate back and front with `--force` after `pnpm cli:build`; reconcile every `.origin` hunk by
  relevance (`catalyst-cli`), revert drift in the three BC-scope files (seed, navigation, icons).
  Then `pnpm db:generate --name add-purchase-invoice-header-review-fields` (two `ADD COLUMN`).
  `packages/cli` needs no change.

### D6 — Extraction writes the snapshot and the manual flag (owner D11, D3)

The mapper adds `extractedData: { header, positions, taxBreakdowns }` (its own mapped values, positions
with their taxes) and `hasManualTaxAmounts: true` to the mapped header; the create-from-extraction
service needs no change beyond types. `meta` stays untouched (T-166 contingency).

### D7 — Frontend: generated header detail and form edited in place (HR-MODULES-001, HR-CODEGEN-001)

- `features/purchase-invoice-header-detail.component.ts` stays the route target of `edit/:id` and
  becomes the review container: `isEditing` signal (read ↔ edit, precedent
  `dashboard/features/dashboard.component.ts:100-145`), split layout with `HlmResizableImports`
  (document | invoice), Modificar/Guardar/Cancelar, existing supplier-document and timeline
  customizations kept. The `mode: 'new'` branch disappears with the route.
- `features/purchase-invoice-header-form.component.ts` hosts the ONE Signal Form of the whole
  invoice: `linkedSignal` model seeded from the loaded invoice, `form()` with `applyEach` over
  `positions` (row schema) and over each `customFieldValues` record, `submit()`, `[formField]`
  bindings; `mode` input is not `input.required` (NG0950). Header controls: `au-async-search-select`
  for the supplier (query with `where` on the `legalEntities` relation = invoice legal entity; the
  current supplier passed as the selected option so it displays when outside the filter; any
  selection event, even of the same supplier, sets `isSupplierSelected` in the model), search
  select for fiscal position, a legal-entity selector (any selection event, even of the same one,
  sets `isLegalEntitySelected`), OUTGOING-only payment method, date pickers, notes; fiscal copy shown
  as read-only text with a link to the supplier record.
- Presentational components in `purchase-invoice-header/ui/` (all layout through Spartan Helm
  primitives): document panel, lines grid (`hlmTable`, precedent
  `automation/rules-engine-definition/ui/rules-engine-definition-editor.component.ts`), line row
  with `au-multiple-search-select` for taxes (active `PURCHASES` taxes of the legal entity's country)
  and unmatched-tax chips, per-line expandable custom-field panel with `au-custom-field-capture-form`
  (owner D7), breakdown table with the automatic/manual switch, totals + warnings, TIN verdict.
- `data-access/purchase-invoice-review.fetcher.ts` (`inject(Apollo)`): preview, save, and the
  supplier-document read that yields a signed URL. `data-access/purchase-invoice-review.derive.ts`:
  pure model ↔ payload mapping, preview-response merge into the view, warning grouping — never
  amounts. The detail resolver also loads positions with taxes, breakdown and line custom-field
  values.
- Live preview: `toObservable(model)` → `debounceTime(300)` → `switchMap(preview)`; loading flag
  with `finalize`, never `tap` (project memory).
- Document panel: PDF (by MIME type/extension) → `au-pdf-viewer [src]`; JPG/PNG → `<img>`. The URL
  comes from the supplier-document find-by-id; it is re-read before any reload when older than
  9 minutes and on the image `error` event; never stored.
- i18n keys under the `business-partner-portal` scope in `frontend/public/i18n/business-partner-portal/{es,en}.json`;
  backend error translations stay the existing ones.

### D8 — Test strategy and runners (TDD active, Complex)

- Backend unit (red first): derivation function, write planner, edition service, context service,
  preview and save handlers, mapper. Runner from `backend/`: `npx vitest run <path>` (the
  `pnpm --filter aurora-back test -- <path>` form runs the whole suite — project memory).
- The update-by-id handler spec is the regression net of the extraction refactor (unchanged).
- Backend e2e: `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts`
  (`npx vitest run --config ./vitest.config.e2e.ts <spec>` from `backend/`, launched by the main
  session: shared DB, migrate-on-boot): preview, atomic save, lock 409 via a fixture move to
  `SENT_TO_SAP`, removed mutations, rules re-evaluation, `extractedData` untouched. DI proven by the
  `AppModule` compile probe.
- Frontend unit: `derive.ts` and ui components; runner from `frontend/`:
  `npx ng test --include='src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**/*.spec.ts' --watch=false`;
  Apollo mocked at `Apollo` level (no `vi.mock` of relative imports). Build proof `npx ng build`.
- CLI-generated output is not TDD'd (exempt); no `.eta` changes.

## Risks / Trade-offs

- [An OCR breakdown with no line taxes becomes an empty derived breakdown on the first save] →
  inherent to owner D3 (base derived from lines); the total warning shows it while editing and
  `extractedData` keeps what was read.
- [Regenerating four modules with `--force` imports template drift] → per-file `.origin` triage by
  relevance; BC-scope files reverted unless proven; `AppModule` compile probe for DI.
- [Removing nine public mutations breaks an unknown external client] → measured: no route, menu or
  consumer outside generated documents; recorded as BREAKING in the proposal.
- [`au-custom-field-capture-form` has no story] → usage lifted from the existing header form; the
  missing story is flagged to the owner per `catalyst-component-catalog` (no task: no incident).
- [Preview traffic while typing] → 300 ms debounce and `switchMap` cancellation; preview reads only.

## Migration Plan

One Drizzle migration adds `has_manual_tax_amounts boolean NOT NULL DEFAULT false` and
`extracted_data jsonb NULL` to the header table. Invoices extracted before the change keep `false`
(automatic amounts) and no snapshot (D2 fallback); there is no production data to backfill. Rollback:
revert the PR and drop the two columns with a new migration.

## Resolved owner decisions

- **Q1** — No separate button: selecting a supplier in the selector (even the same one) sets
  `isSupplierSelected`, and the save then repeats the copy with its `MANUAL_ASSIGNMENT` trace; an
  untouched selector copies nothing. Recorded as a new case of BR-006 (no derogation).
- **Q2** — Pass-through follows BR-012 and PRD F6: out of the derived subtotal, breakdown amount =
  base, adds to the total.
