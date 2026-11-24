## 0. Preconditions

- [x] 0.1 From the worktree root run `bash scripts/worktree-link.sh`, `pnpm install` and `pnpm cli:build`; verify `catalyst --version` runs the freshly built `packages/cli/dist`

## 1. YAML declarations

- [x] 1.1 In `blueprint/business-partner-portal/purchase-invoice-header.aurora.yaml` add `hasManualTaxAmounts` (boolean, not null, default false) and `extractedData` (jsonb, nullable, `readOnly: true`) with WHY descriptions (writer = pipeline only, shape `{ header, positions[], taxBreakdowns[] }`, deliberate snapshot never synced, distinct from `supplier-document.ocrData` and from `meta`), the `preview` (query, post) and `save` (mutation, post) `additionalApis`, and `{ operation: create, layers: [ui] }` in `excludedOperations`; verify the YAML loads with `catalyst generate back module --name=business-partner-portal/purchase-invoice-header --force` in task 2.1
- [x] 1.2 In `purchase-invoice-position`, `purchase-invoice-position-tax` and `purchase-invoice-tax-breakdown` YAMLs add `{ operation: create, layers: [api, ui] }`, plain `updateById` and `deleteById`, and `excludedFiles` for the create DTO and the update/delete-by-id controllers and resolvers (precedent `blueprint/automation/rules-engine-rule.aurora.yaml:132-154`); verify after task 2.1 that no `@app` create/update/delete service of those modules was removed (`git status` shows no deleted `application/` files)

## 2. Generation, reconciliation and migration

- [x] 2.1 Run `catalyst generate back module --name=business-partner-portal/<module> --force` for the four modules; reconcile each `.origin` file one by one by relevance (`catalyst origin diff` → accept/reject/hand-apply, never a directory accept), revert drift in `business-partner-portal.seed.ts`, navigation and icons unless it belongs to this change; verify `catalyst origin list backend/` is empty and `pnpm back:graphql:types` regenerates `@api/graphql.ts` with the two new operations and without the nine child mutations
- [x] 2.2 Re-apply the hand-written GraphQL inputs/outputs of preview and save in `@api/business-partner-portal/purchase-invoice-header/graphql/` (D3); verify the SDL compiles by running `pnpm back:graphql:types` with no error
- [x] 2.3 Run `catalyst generate front module --name=business-partner-portal/<module> --force` for the four modules; keep the hand-written customizations of the header detail and form (reject drift), let the child modules' `*.graphql.ts` drop the removed mutations; verify `catalyst origin list frontend/` is empty, `pnpm front:graphql:types` passes and the generated routes no longer contain `purchase-invoice-header/new`
- [x] 2.4 Run `pnpm db:generate --name add-purchase-invoice-header-review-fields` from the root; verify the `migration.sql` contains only the two `ADD COLUMN` statements (`has_manual_tax_amounts boolean DEFAULT false NOT NULL`, `extracted_data jsonb`) and `pnpm db:check` exits 0

## 3. Extraction snapshot and manual flag

- [x] 3.1 Write failing specs in `business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.spec.ts`: the mapped header carries `hasManualTaxAmounts: true` and `extractedData` equal to the mapped `{ header, positions (with taxes), taxBreakdowns }`; verify they fail with `npx vitest run src/@app/business-partner-portal/shared/purchase-invoice-extraction/` from `backend/`
- [x] 3.2 Implement it in the mapper (cite `@rule BR-BPP-SUPPLIER-DOCUMENT-013` and the new extractedData rule in its JSDoc); verify the specs of 3.1 and the existing create-from-extraction spec pass

## 4. Pure derivation (D1)

- [x] 4.1 Write failing specs for `businessPartnerPortalDerivePurchaseInvoiceReview` in `purchase-invoice-header/shared/functions/`: line-tax amount = amount × pct rounded; catalog percentage wins over a client value; unmatched stored row keeps its pct/label; breakdown grouping by key with derived base; automatic amount; manual amount from payload, then stored row, then base × pct; subtotal = Σ lines excluding lines with a `PASS_THROUGH` tax, whose breakdown row amount = base and adds to the total (100 with VAT 21 % + 20 pass-through → subtotal 100, expected total 141); signed `taxAmount` with withholdings; read total untouched; `TAX_AMOUNT_MISMATCH` beyond `rowAmountTolerance` (equal-to-tolerance accepted); `TOTAL_AMOUNT_MISMATCH` beyond `totalAmountTolerance`; `TAX_UNMATCHED`; TIN verdict match/mismatch/no-verdict with the D2 fallback order; verify they fail with `npx vitest run src/@app/business-partner-portal/purchase-invoice-header/shared/functions/`
- [x] 4.2 Implement the function reusing `businessPartnerPortalValidatePurchaseInvoiceTaxes`, `businessPartnerPortalRoundAmount` and `businessPartnerPortalTinsMatch` (no copy), export it through both barrels, cite `@rule BR-BPP-PURCHASE-INVOICE-HEADER-003`, `-011`, `-012` and the new derivation rule; verify 4.1 passes and the tax-rules spec still passes
- [x] 4.3 Unassigned read rows (owner decision, CORVELA): failing specs first for `unassignedReadTaxBreakdowns` (listed when no derived row explains it; same `taxId`; same percentage rounded; no-percentage row explained by an equal amount within `rowAmountTolerance`, equal-to-tolerance accepted; one derived row explains at most one read row; taxId match not stolen by an earlier percentage match), the `UNASSIGNED_READ_TAX_BREAKDOWN` warning (new trace event type in the trace YAML, field-schema and SDL; `pnpm back:graphql:types` and `pnpm front:graphql:types` regenerated), the context service `readBreakdowns` (snapshot rows, else stored rows) and the builder; then implement; verify with `npx vitest run src/@app/business-partner-portal/ src/@api/business-partner-portal/` from `backend/`

## 5. Write plan (D4)

- [x] 5.1 Write failing specs for `businessPartnerPortalBuildPurchaseInvoiceReviewWritePlan`: new/updated/deleted positions with `positionNumber` = order; position taxes created/kept/deleted (a catalog-chosen row gets the catalog percentage and NULL label); breakdown rows matched by key keep id and label, leftovers deleted, missing created; deleting a line deletes its taxes; verify they fail with `npx vitest run src/@app/business-partner-portal/purchase-invoice-header/shared/functions/`
- [x] 5.2 Implement the planner; verify 5.1 passes

## 6. Shared edition service extracted from update-by-id (D4)

- [x] 6.1 Write failing specs for `BusinessPartnerPortalPurchaseInvoiceHeaderEditionService` (`loadEditable` rejects SENT/ARCHIVED with 409; `prepare` checks OUTGOING only when `paymentMethodId` is present, copies on a changed non-null id OR when `isSupplierSelected` is passed (same supplier re-selected → copy + `MANUAL_ASSIGNMENT` trace; same for `isLegalEntitySelected` and the legal entity; untouched → no copy) and lets the copy win; `persist` writes row, traces and custom-field values with the given tx; `afterCommit` runs the BLOCKED release + identification or the rules evaluation alone and reports `isDeleted`); verify they fail with `npx vitest run src/@app/business-partner-portal/purchase-invoice-header/shared/services/`
- [x] 6.2 Implement the service (leaf imports, `Obj.diffAtomic` per HR-PERSISTENCE-001, cite `@rule BR-BPP-PURCHASE-INVOICE-HEADER-006`, `-007`, `-016`) and refactor the update-by-id handler to call it without changing its behavior; verify 6.1 passes and `business-partner-portal-update-purchase-invoice-header-by-id.handler.spec.ts` passes UNCHANGED

## 7. Review context loader (D2)

- [x] 7.1 Write failing specs for `BusinessPartnerPortalPurchaseInvoiceReviewContextService`: loads invoice with category, legal entity, catalog by country through the purchase-tax port, stored position taxes and breakdown, supplier master tin, `extractedData`, and the `SUPPLIER_TIN_MISMATCH` trace only when the snapshot is absent; verify they fail with `npx vitest run src/@app/business-partner-portal/purchase-invoice-header/shared/services/`
- [x] 7.2 Implement it and register it in `business-partner-portal.module.ts`; verify 7.1 passes

## 8. Preview operation

- [x] 8.1 Write failing specs for the scaffolded preview handler (returns the D1 result for the payload; writes nothing: no create/update/delete service and no transaction is called) and for its resolver and controller (parse only, `@Auth('businessPartnerPortal.purchaseInvoiceHeader.get')`); verify they fail with `npx vitest run src/@app/business-partner-portal/purchase-invoice-header/application/preview/ src/@api/business-partner-portal/purchase-invoice-header/`
- [x] 8.2 Refine the scaffold (payload types → auth → return → services → logic, `catalyst-handler-composer`); verify 8.1 passes

## 9. Save operation

- [x] 9.1 Write failing specs for the save handler: lock rejects before any write and without evaluation; FieldSchema violations reject with 400 before the first write; legal-entity assignment on an invoice without one (preview and save take the payload `legalEntityId`; copy when `isLegalEntitySelected` or the id changed); one transaction for header delta (derived subtotal/taxAmount, flag), child plan, header and line custom-field values and copy traces; a failing child write rolls everything back; derived values equal the preview's; after commit only the rules evaluation runs (no move to EXTRACTED, no tax validation) except the BLOCKED release; returns the saved invoice when a rule deleted it; verify they fail with `npx vitest run src/@app/business-partner-portal/purchase-invoice-header/application/save/`
- [x] 9.2 Refine the scaffolded handler, resolver and controller (`@Auth('businessPartnerPortal.purchaseInvoiceHeader.update')`, `@CurrentAccount()`), cite `@rule BR-BPP-PURCHASE-INVOICE-HEADER-006`, `-007`, `-016` and the new derivation rule; verify 9.1 passes and the `AppModule` compile probe (`backend/test/app.e2e-spec.ts`) passes (unit part verified; the probe runs in the main session)

## 10. Backend acceptance

- [x] 10.1 Write `backend/test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts`: preview over GraphQL and REST; atomic save (header, lines, taxes, breakdown, custom fields) with rules re-evaluation; 409 for an invoice moved to `SENT_TO_SAP` by a fixture transition; 400 for an INCOMING payment method; `extractedData` unchanged by a save; the nine child mutations answer "Cannot query field" and their REST endpoints 404; verify it passes with `npx vitest run --config ./vitest.config.e2e.ts test/acceptance/business-partner-portal/purchase-invoice-review.e2e-spec.ts` from `backend/` (main session, shared DB)

## 11. Frontend data access

- [x] 11.1 Write failing specs for `data-access/purchase-invoice-review.derive.ts` (model from loaded invoice, payload from model with client ids, `positionNumber` order and `isSupplierSelected` and `isLegalEntitySelected` true only after a selector selection, no amount in the payload, preview response merged into the view, warnings grouped by target); verify they fail with `npx ng test --include='src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**/*.spec.ts' --watch=false` from `frontend/`
- [x] 11.2 Implement the derive file and `data-access/purchase-invoice-review.fetcher.ts` (preview, save, supplier-document signed-URL read); extend the detail resolver to load positions with taxes, breakdown and line custom-field values; verify 11.1 passes and the resolver spec passes

## 12. Frontend review screen

- [x] 12.1 Write failing component specs for the `ui/` pieces: document panel (PDF → viewer, image → `<img>`, URL re-read on image error and after 9 minutes), lines grid (add, delete, reorder, read-only quantity/unit price/product code), line tax selector with unmatched chips, per-line custom-field panel, breakdown switch and editable manual amounts, totals and warnings, TIN verdict showing both tins; verify they fail with the scoped `npx ng test --include=...` of 11.1
- [x] 12.2 Implement the `ui/` components with Spartan Helm primitives only; verify 12.1 passes
- [x] 12.3 Write failing specs for the header form as the single invoice Signal Form (supplier selector filtered by legal entity, showing an out-of-filter current value, legal-entity selector (assigns one to an invoice without it; re-selecting sets `isLegalEntitySelected`), re-selecting the same supplier sets `isSupplierSelected`, OUTGOING-only payment methods, fiscal copy read-only, `applyEach` over positions and custom fields, debounced preview, submit payload) and for the detail container (opens read-only, Modificar hidden for SENT/ARCHIVED, Modificar → edit, Cancelar restores, Guardar → read-only with the saved invoice); verify they fail with the scoped `npx ng test --include=...`
- [x] 12.4 Rewrite `features/purchase-invoice-header-form.component.ts` and `features/purchase-invoice-header-detail.component.ts` in place (split layout with `HlmResizableImports`, timeline and source-document customizations kept); verify 12.3 passes and `npx ng build` succeeds
- [x] 12.5 Unassigned read rows in the breakdown: failing specs for `viewFromModel`/`mergePreviewIntoView` (`unassignedReadTaxBreakdowns`) and `PurchaseInvoiceBreakdown` (listed in edit mode with its warning and outside the totals, label/percentage/base when present, nothing in read-only mode); implement with the preview document field and the es/en keys `UnassignedReadTax` and `UnassignedReadTaxWarning`; verify with the scoped `npx ng test` run

## 13. Routes and list

- [x] 13.1 Verify the regenerated `business-partner-portal.routes.ts` keeps `purchase-invoice-header/edit/:id` on the detail component and has no `/new`, and that the list has no "New" button; re-apply any hand-added route the regen dropped; verify with `npx ng build` and the list component spec

## 14. Translations

- [x] 14.1 Add the screen keys (Modificar, Guardar, Cancelar, automatic/manual switch, warnings, TIN verdict, unmatched tax, document panel states) to `frontend/public/i18n/business-partner-portal/es.json` and `en.json`; verify every key used in the new templates exists in both files (grep over the templates) and the screen renders in both languages

## 15. Documentation

- [x] 15.1 Update `blueprint/business-partner-portal/CONTEXT.md`: `purchase-invoice-header` row (`hasManualTaxAmounts`, `extractedData` written only by the pipeline), the review screen and its two operations, the removed child write endpoints, and *Invoice Calculations* (derived subtotal/taxAmount, fixed read total); verify no section still says the child modules are written through their own endpoints

## 16. Verification gates

- [x] 16.1 SPEC CONFORMITY — in FRESH context, by a read-only verifier (not the implementer): walk every requirement and scenario of both delta specs and classify each as implemented / partial / missing with file:line and covering test; send any partial or missing item back to implementation before 16.2
- [x] 16.2 SECURITY REVIEW — `/security-review` over the change's diff in FRESH context (new public query and mutation with `@Auth`, removed mutations, permission wiring); fix confirmed findings before 16.3
- [x] 16.3 FINAL VERIFICATION — `judgment-day` with two blind judges in FRESH context, orchestrator-verified findings, fixes, one scoped re-judge; judges also check test quality ("would this test fail if the logic broke?"); no `/code-review high` because `packages/` is not touched
- [x] 16.4 Run Prettier and the barrels lint on the diff, the scoped backend and frontend specs, `pnpm br:validate` and `pnpm hr:validate`; tick each acceptance criterion of T-154 with its evidence before opening the PR

## 17. After archive

- [x] 17.1 After `/opsx:archive`, run `/business-rules:promote` to create the two new `purchase-invoice-header` rules (the derivation rule includes the pass-through case), add the review-selection case (supplier and legal entity) to BR-BPP-PURCHASE-INVOICE-HEADER-006 in Spanish (no derogation), fill their Spanish body and cases, set them `active`, and verify `pnpm br:generate && pnpm br:validate` exit 0
