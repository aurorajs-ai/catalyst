Paths: `BPP` = `backend/src/@app/business-partner-portal`, `PIH` = `BPP/purchase-invoice-header/shared`,
`FPIH` = `frontend/src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header`.
TDD is active: every red task runs its spec and sees it fail before the green task. Backend runner:
`pnpm --filter aurora-back test <spec path>`; frontend runner:
`pnpm --filter aurora-front test --include=<spec path> --watch=false` (no `--` before the flags).

## 1. Field code length 128 (automation, generated)

- [x] 1.1 Set `code.maxLength: 128` in `blueprint/automation/rules-engine-field.aurora.yaml` and say in its description that a consumer may build codes from a prefix plus a 64-character identifier; verify with `git diff` that only that property changed.
- [x] 1.2 Run `pnpm cli:build`, then `catalyst generate back module --name=automation/rules-engine-field --force` and `catalyst generate front module --name=automation/rules-engine-field --force`; reconcile every `.origin` one file at a time (`catalyst origin diff <path>`), keeping only the length hunks; revert `automation.seed.ts`, `automation.navigation.ts` and `automation-icons.providers.ts` unless their diff belongs here, and check the "Reglas" entry and panel routes survive. Verify `catalyst origin list` is empty and `backend/src/@app/automation/rules-engine-field/infrastructure/drizzle/automation-drizzle-rules-engine-field.schema.ts` declares `length: 128`.
- [x] 1.3 Run `pnpm db:generate --name widen-rules-engine-field-code`; verify the new `backend/src/database/migrations/drizzle/<timestamp>_widen-rules-engine-field-code/migration.sql` holds only the `ALTER COLUMN "code" SET DATA TYPE varchar(128)` and that `pnpm db:check` exits 0.
- [x] 1.4 Run `npx vitest run src/@app/automation/ src/@bridges/automation/` from `backend/` and verify both stay green after the regen.

## 2. Codes and discrepancy facts (pure functions)

- [x] 2.1 RED: write `PIH/functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.spec.ts` covering the six code families of design D2, `UPPER_SNAKE` over every code of `BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_FIXED_SEED` (`supplierInvoiceNumber` → `DISCREPANCY_SUPPLIER_INVOICE_NUMBER`, `quantity` → `DISCREPANCY_LINE_QUANTITY`, `supplierAddressLine1` → `DISCREPANCY_SUPPLIER_ADDRESS_LINE1`) and keys kept verbatim (`Locator` and `locator` give two codes); run it and see it fail.
- [x] 2.2 GREEN: implement `PIH/functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.ts` and export it from `PIH/functions/index.ts`; verify 2.1 passes.
- [x] 2.3 RED: write `PIH/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.spec.ts`: header `true` only for a discrepant read of the same scope, origin and code, `false` otherwise and for `null` reads; a LINE field resolves one boolean per position of the invoice (matched by position id), `false` for a position without a discrepant read, all `false` for `null` reads, `[]` without positions; a CUSTOM read never answers for the FIXED field of the same code; see it fail.
- [x] 2.4 GREEN: implement `PIH/functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.ts` (cite `@rule BR-BPP-PURCHASE-INVOICE-HEADER-027`), export it from the barrel; verify 2.3 passes.

## 3. Dictionary-derived fields of the business table

- [x] 3.1 RED: write `PIH/services/business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.spec.ts`: given 20 FIXED seed rows, a header `TEXT` definition `agencyCode` and a line `SELECT` definition `locator`, the service returns `CF_agencyCode`, `LINE_CF_locator` (`isLine`, `OPTIONS`) and 22 `OPTIONS` discrepancy fields (options Yes `true` / No `false`), `isLine` on the line ones only; `LINE_CF_*` per type (`TEXT`/`DATE`/`BOOLEAN` → `TEXT`, `NUMBER` → number, `SELECT` → option code, none for `MULTISELECT`/`ENCRYPTED`); the line resolver reads the positions ordered by `positionNumber` and each position's values with the run's `RepositoryOptions`, `null` for a position without value; discrepancy resolvers read `item.stepTwoFieldReads` (a line one also reads the positions); labels per design D5. See it fail.
- [x] 3.2 GREEN: implement the service (move `customField`/`customFieldOptions`/`translatedText` out of the registration; codes from 2.2, facts from 2.4; leaf-path imports of the seed constant and `BusinessPartnerPortalGetPurchaseInvoicePositionsService`; type-only import of `BusinessPartnerPortalExtractionStepTwoFieldRead`), cite `@rule BR-BPP-PURCHASE-INVOICE-HEADER-025`, export it from `PIH/services/index.ts` and add it to the providers of `backend/src/@api/business-partner-portal/business-partner-portal.module.ts`; verify 3.1 passes.
- [x] 3.3 RED: update `PIH/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.spec.ts`: boot reads `listActiveDefinitions` for HEADER and POSITION once each and calls `registerEntity` once with the shared fields, `STATE`, the supplier/legal-entity condition and the dictionary fields; no field code contains a definition id; see it fail.
- [x] 3.4 GREEN: wire the service into `PIH/services/business-partner-portal-purchase-invoice-header-rules-engine.registration.ts`, widen its item type with `stepTwoFieldReads`, keep `@rule BR-BPP-PURCHASE-INVOICE-HEADER-025`; verify 3.3 and the identification registration spec pass.

## 4. The reads reach only the first evaluation after step 2

- [x] 4.1 RED: in `PIH/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.spec.ts` assert that `main({ invoiceId, stepTwoFieldReads })` hands the evaluator the invoice plus those reads, `main({ invoiceId })` hands `stepTwoFieldReads: null`, and `identifySupplier` hands the invoice unchanged; see it fail.
- [x] 4.2 GREEN: add the optional `stepTwoFieldReads` input to `main` in `PIH/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.ts`; verify 4.1 passes.
- [x] 4.3 RED: in `BPP/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.service.spec.ts` assert that `resume(invoiceId, reads)` passes the reads to the business evaluation, that `main` with every origin passes none, and that a required-field stop runs no business evaluation; in `BPP/shared/extraction-step-two/business-partner-portal-extraction-step-two.worker.spec.ts` assert the worker resumes with `reconciliation.entries`; in `PIH/services/business-partner-portal-purchase-invoice-header-edition.service.spec.ts` assert the save's business evaluation carries no reads. See them fail.
- [x] 4.4 GREEN: change `resume` and `runSecondHalf` in `business-partner-portal-purchase-invoice-identification.service.ts` and the `resume` call in `business-partner-portal-extraction-step-two.worker.ts`; cite `@rule BR-BPP-PURCHASE-INVOICE-HEADER-031` and `-029` where already cited; verify 4.3 passes.
- [x] 4.5 Run `pnpm --filter aurora-back test src/@app/business-partner-portal/` and the AppModule DI probe (`backend/test/app.e2e-spec.ts`, launched by the user) to confirm the new provider and leaf imports close no require cycle.

## 5. «Aprobar y reprocesar» on the review screen

Depends on the owner's answer to design D8 (target state id). Tasks below follow the documented hypothesis.

- [x] 5.1 RED: in `FPIH/data-access/purchase-invoice-review.derive.spec.ts` cover `canApproveAndReprocess` (true only for state code `IN_REVIEW`) and `extractedStateIdOf` (the `EXTRACTED` `toState.id` from `stateHistories`, null without one); see it fail.
- [x] 5.2 GREEN: implement both in `FPIH/data-access/purchase-invoice-review.derive.ts` and add `code` to `stateHistories.toState` inside the `#region customizations` of `FPIH/data-access/purchase-invoice-header.graphql.ts`; verify 5.1 passes.
- [x] 5.3 RED: in `FPIH/data-access/purchase-invoice-review.fetcher.spec.ts` assert `transitionPurchaseInvoice(id, toStateId)` mutates `transitionPurchaseInvoiceHeaderMutation` with `{ payload: { id, toStateId } }` and returns the invoice; see it fail.
- [x] 5.4 GREEN: implement it in `FPIH/data-access/purchase-invoice-review.fetcher.ts`; verify 5.3 passes.
- [x] 5.5 RED: in `FPIH/features/purchase-invoice-header-detail.component.spec.ts` cover: button shown for `IN_REVIEW` in view mode only; click calls the transition with the `EXTRACTED` id, disables the button while running, re-reads the invoice, shows it and toasts; a failed transition keeps the invoice; see it fail.
- [x] 5.6 GREEN: add the button and handler inside the `#region customizations` of `FPIH/features/purchase-invoice-header-detail.component.ts` (Spartan `hlmBtn`, explicit transloco scope) and the keys `business-partner-portal.purchase-invoice-header.ApproveAndReprocess` and its success text to `frontend/public/i18n/business-partner-portal/{en,es}.json` («Aprobar y reprocesar» / "Approve and reprocess"); verify 5.5 passes and `pnpm --filter aurora-front test --include=src/app/domains/admin/apps/business-partner-portal/purchase-invoice-header/**/*.spec.ts --watch=false` is green.

## 6. Verification

- [x] 6.1 Run Prettier and the barrels lint on the diff (`pnpm --filter aurora-back format`, `pnpm back:lint`, front lint) and verify no finding.
- [x] 6.2 SPEC CONFORMITY (fresh context, read-only verifier, not the implementer): walk every requirement and scenario of the three delta specs, classify each as implemented, partial or missing with file:line and the covering test; checked boxes here are not evidence. Any partial or missing item returns to implementation before 6.3.
- [x] 6.3 FINAL VERIFICATION (fresh context, not the implementer): `judgment-day` with two blind judges, the orchestrator verifies every severe finding against the code, fixes, then one scoped re-judge. Judges check test quality: each new test must fail if the logic it covers breaks.
- [x] 6.4 Tick every acceptance criterion of Backlog T-277 with its evidence before opening the PR to `main`.

## 7. After archive

- [x] 7.1 After `/opsx:archive`, run `/business-rules:promote` to derogate BR-BPP-PURCHASE-INVOICE-HEADER-025, create its successor and the discrepancy-lifetime rule, fill their bodies, then `pnpm br:generate && pnpm br:validate`; replace the `@rule` citations of BR-025 in the touched code by the successor id.
