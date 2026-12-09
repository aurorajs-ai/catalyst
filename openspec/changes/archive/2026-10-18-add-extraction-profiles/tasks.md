## 1. Worktree setup

- [x] 1.1 In the `T-275` worktree run `bash scripts/worktree-link.sh`, `pnpm install` and `pnpm cli:build` (the global `catalyst` runs `packages/cli/dist/`); verify `node packages/cli/bin/run.js --version` prints a version and `backend/.env` exists

## 2. Schema (YAML first) — CLI-generated output is exempt from TDD

- [x] 2.1 In `blueprint/business-partner-portal/extraction-field.aurora.yaml` change `front.displayField` to `'{code} ({scope}, {origin})'` (design D3); verify with `grep -rn "displayField" frontend/src/app/domains/admin/apps/business-partner-portal/extraction-field/` whether the dictionary's own generated files consume it, and note the answer for 3.1
- [x] 2.2 Create `extraction-template-field.aurora.yaml`, `legal-entity-extraction-field.aurora.yaml` and `partner-extraction-field.aurora.yaml` per design D1 (module description before `aggregateProperties`, a WHY description on every field, `hasTenant: false` declared, `id`/`rowId` first and timestamps last, `extractionFieldId` and owner FK `createOnly` with `avoidConstraint: true`, composite unique `indexFields` on the owner FK, `admittedValues` as `array` of `varchar(128)` with `widget.type: dialog-string-list` and its category-1 justification in the description, `excludedOperations` with `delete` excluded in `api` and `ui` only); verify every `indexName` is ≤ 63 characters and each file validates against the Aurora schema (`catalyst-schema` skill)
- [x] 2.3 Add the `extractionFields` one-to-many `grid-elements-manager` property to `legal-entity.aurora.yaml` and `business-partner.aurora.yaml` (design D2, same shape as their `contacts`); verify `git diff blueprint/` shows only these additions and the D3 edit

## 3. Generation, reconciliation and migration — CLI-generated output is exempt from TDD

- [x] 3.1 Run `node packages/cli/bin/run.js generate back module --name=business-partner-portal/<module>` and `generate front module` for `extraction-template-field`, `legal-entity-extraction-field` and `partner-extraction-field`, and for `extraction-field` only if 2.1 found a consumer of `displayField`; verify each `backend/src/@app/business-partner-portal/<module>/` has the `delete` (many) handler and no `upsert`/`createBatch`, and the frontend embed forms exist for the two owned modules
- [x] 3.2 Regenerate `legal-entity` and `business-partner` back and front with `--force`; verify the detail components of both parents render an `extractionFields` grid-elements-manager
- [x] 3.3 Run `catalyst origin list --json` and reconcile each `.origin` one file at a time (`catalyst origin diff <path>`, never a directory): keep only hunks that exist because of this change, preserve every customization of `legal-entity` and `business-partner`; verify `catalyst origin list` is empty
- [x] 3.4 In `business-partner-portal.seed.ts`, `business-partner-portal.navigation.ts` and `business-partner-portal-icons.providers.ts` keep only the permissions of the three new modules and the sidebar entry and icon of `extraction-template-field`; revert every other hunk (design D2); verify with `git diff` that no other module entry changed and that permission names in the seed are unique
- [x] 3.5 Run `pnpm db:generate --name add-extraction-profiles`; review `migration.sql` (three tables, the named indexes, `admitted_values` as a varchar array, no foreign key constraints) and verify `pnpm db:check` exits 0

## 4. Effective profile — pure merge (TDD)

- [x] 4.1 Write the failing test `backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.merge.spec.ts` (design D7): supplier beats legal entity beats global; the winning row wins whole (its empty context or empty values never fall back); fields merge independently; absent levels; empty input yields no entry; dictionary context and profile context come out separately; NULL `admittedValues` becomes `[]`; stable order by scope then code; verify `pnpm --filter aurora-back test src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile.merge` fails for the missing module
- [x] 4.2 Implement `business-partner-portal-extraction-profile.merge.ts` and the exported `BusinessPartnerPortalEffectiveExtractionField` type (design D4); verify 4.1 passes and that swapping the level order or concatenating contexts makes it fail

## 5. Effective profile — service (TDD)

- [x] 5.1 Write the failing test `business-partner-portal-extraction-profile.service.spec.ts` with in-memory doubles of the generated find-by-id and `get` handlers that filter by the received `where` (design D7): NULL `businessPartnerId` or `legalEntityId` skips that read; another legal entity's rows do not apply; unknown invoice propagates not-found; `handlerMeta` reaches every read; each `get` asks for `relations: { extractionField: true }`; no write handler is called; AC #3 — after changing the in-memory global row, invoices of two suppliers without own rows both return the new values and an invoice of a supplier with its own row keeps its values; verify it fails
- [x] 5.2 Implement `business-partner-portal-extraction-profile.service.ts` (`main(invoiceId, handlerMeta?)`, design D4) and export both files from the BC `shared/services/index.ts` and `shared/index.ts`; verify 5.1 passes

## 6. Dictionary reconciliation deletes the configuration rows (TDD)

- [x] 6.1 Extend `backend/src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-custom-reconciler.service.spec.ts`: with stale ids, the three configuration `delete` handlers receive `{ where: { extractionFieldId: { in: staleIds } } }` with the transaction's `handlerMeta`, all before the dictionary delete (assert call order); with nothing stale, none is called and no transaction opens; verify it fails
- [x] 6.2 Inject the three generated `delete` (many) handlers into `BusinessPartnerPortalExtractionFieldCustomReconcilerService` and call them inside the existing transaction before the dictionary delete (design D5), keeping its `@rule BR-BPP-EXTRACTION-FIELD-002` citation; verify 6.1 and the existing reconciler specs pass with `pnpm --filter aurora-back test src/@app/business-partner-portal/extraction-field/`

## 7. Backend wiring

- [x] 7.1 Register `BusinessPartnerPortalExtractionProfileService` in the `/* #region customizations */` providers of `backend/src/@api/business-partner-portal/business-partner-portal.module.ts` (HR-MODULES-001); verify `pnpm --filter aurora-back exec tsc --noEmit` passes
- [x] 7.2 Boot the backend (`pnpm dev`) and verify no DI error in the banner, the three tables exist, and a GraphQL `get` on each new module with `relations: { extractionField: true }` returns the dictionary field; then call the service once for a real invoice id (scratch script or REPL, not committed) and verify the merged result

## 8. Frontend

- [x] 8.1 Verify that the generated `extraction-template-field-form`, `legal-entity-extraction-field-form-embed` and `partner-extraction-field-form-embed` render `admittedValues` with `<au-string-list mode="dialog">` bound through `[formField]`, with the `StringList.*` translations and the 128-character entry validator (design D1, D6); no hand-written field
- [x] 8.2 (superseded by 8.1: the admitted-values field is generated by `widget.type: dialog-string-list`)
- [x] 8.3 Write the failing component specs for the prefill, `new` mode only, with the GraphQL documents stubbed: a legal-entity row takes the global row of the picked field; a supplier row takes the row of its first legal entity, else the global row; no row above keeps the defaults; `edit` mode never queries; verify they fail
- [x] 8.4 Implement the prefill in the two embed forms inside `#region AI customizations`, using the existing generated `get` documents of `extraction-template-field`, `business-partner-legal-entity` and `legal-entity-extraction-field` (design D6, no new endpoint); verify 8.3 passes
- [x] 8.5 Add en/es i18n for the three modules' fields, titles, the parents' `ExtractionFields` grid title (the list editor's texts are the existing `StringList.*` keys); verify no missing-key warning in the browser console
- [x] 8.6 In the running panel: create, edit and delete a global row from its list; add, edit and remove a row from the legal-entity grid and from the business-partner grid (an edit must save, see design Risks on `createOnly`); check that the field picker shows code, scope and origin, that the prefill fills the form, and that in the embed forms the admitted-values dialog opens over the form dialog and an outside click closes only the list; verify each by reloading the page

- [x] 8.7 Generator fix found in 8.6 (owner decision: fix where it is born): in `mode="embed"` the generated list has no route resolver, so every synchronous relation's `<rel>Options` stays `[]` and the embed form's `select` opens empty (`__module_name__-list.component.ts.eta`). Write the failing `.eta` test first, then make the embed list load each synchronous relation's options on init with the same `get` the resolver uses; regenerate the front of `legal-entity-extraction-field` and `partner-extraction-field`, reconcile their `.origin` files one by one keeping the `#region AI customizations` blocks, and verify the field picker of both embed forms lists the dictionary in the browser

## 9. Documentation and business rules

- [x] 9.1 Update `blueprint/business-partner-portal/CONTEXT.md` (Spanish prose): rows in the Modules table and a section "Perfiles de extracción" (three levels, uniqueness, effective profile with the most concrete row winning whole and the dictionary context apart, prefill as a guide, deletion by the reconciliation, NULL supplier or legal entity); add the cascade to the "Extraction Field Dictionary" reconciliation paragraph; verify with `git diff` that no other section changed
- [x] 9.2 Check that every implementation task that touched code of an active rule carries its `@rule` JSDoc (6.2 keeps `BR-BPP-EXTRACTION-FIELD-002`; the new rules are cited in 11.1 after promote assigns ids); verify with `grep -rn "@rule" backend/src/@app/business-partner-portal/extraction-field/ backend/src/@app/business-partner-portal/shared/services/business-partner-portal-extraction-profile*`

## 10. Verification

- [x] 10.1 Run `pnpm --filter aurora-back test src/@app/business-partner-portal/` and the frontend specs of 8.1 and 8.3; verify all pass
- [x] 10.2 Run Prettier on the hand-written files of the diff only (not `blueprint/` or `scripts/`) and `pnpm hr:lint-barrels`; verify both exit 0
- [x] 10.3 Run `pnpm --filter aurora-back build` and `npx ng build` from `frontend/`; verify both succeed
- [x] 10.4 Run `pnpm db:check` and `pnpm br:validate`; verify exit 0 (no drift, no warnings)
- [x] 10.5 SPEC CONFORMITY: in FRESH context, not the implementer, a read-only verifier (Read/Grep/Glob plus Bash for scoped tests) walks every requirement and scenario of `specs/business-partner-portal-extraction-profiles/spec.md` and `specs/business-partner-portal-extraction-field-dictionary/spec.md`, classifies each as implemented, partial or missing with file:line and the covering test; checked boxes do not count as evidence; send any partial or missing item back to implementation before 10.6
- [x] 10.6 SECURITY REVIEW: run `/security-review` over the diff in FRESH context (new `@Auth`-protected GraphQL/REST endpoints of three modules and their permissions in `business-partner-portal.seed.ts`); fix confirmed findings before 10.7
- [x] 10.7 FINAL VERIFICATION: run `judgment-day` (two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge) in FRESH context, not the implementer, adding `/code-review high` if the diff touches `packages/`; the judges check test quality (would each new test fail if its logic broke); only then tick the acceptance criteria of T-275 with evidence and open the PR to `main`

## 11. Closing

- [x] 11.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize the extension of `BR-BPP-EXTRACTION-FIELD-002` and the new rules in `extraction-field` and `partner-extraction-field`; then add their `@rule` citations to the reconciler, the merge and the effective-profile service, and run `pnpm br:validate`
