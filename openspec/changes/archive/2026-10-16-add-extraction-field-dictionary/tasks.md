## 1. Worktree setup

- [x] 1.1 In the `T-274` worktree run `bash scripts/worktree-link.sh` and `pnpm install`, then `pnpm cli:build` (the global `catalyst` runs `packages/cli/dist/`); verify `node packages/cli/bin/run.js --version` prints a version and `backend/.env` exists

## 2. Schema (YAML first)

- [x] 2.1 Create `blueprint/business-partner-portal/extraction-field.aurora.yaml` per design D1: aggregate `BusinessPartnerPortalExtractionField`, `hasOAuth: true`, `hasTenant: false`, `hasAuditing: true`, `front.detailMode: dialog`, `front.displayField: code`; properties `id`, `rowId` (index `bpp_extraction_field_row_id`), `scope` and `origin` (enums, `nullable: false`, `createOnly: true`), `code` (`varchar(64)`, `createOnly: true`), `context` (`text`, nullable), `createdAt`/`updatedAt`/`deletedAt`; composite unique `(scope, origin, code)` named `bpp_extraction_field_scope_origin_code`; verify the file validates against the Aurora schema (`catalyst-schema` skill)
- [x] 2.2 Declare `excludedOperations` per D1 (`count`, `create`, `deleteById`, `getRaw`, `max`, `min`, `sum`, `update`, `updateAndIncrement`, `upsert` everywhere; `createBatch` and `delete` in `api` and `ui` only) and verify by reading `packages/cli/src/generator/domain/excluded-operations.ts` that every entry parses in its layer-qualified form

## 3. Generation

- [x] 3.1 Run `node packages/cli/bin/run.js generate back module --name=business-partner-portal/extraction-field`; verify `backend/src/@app/business-partner-portal/extraction-field/` exists with `createBatch` and `delete` handlers and no `create`/`update`/`upsert` handler
- [x] 3.2 Run `node packages/cli/bin/run.js generate front module --name=business-partner-portal/extraction-field`; verify the list and dialog exist under `frontend/src/app/domains/admin/apps/business-partner-portal/extraction-field/`
- [x] 3.3 Run `catalyst origin list --json` and reconcile each `.origin` file one at a time (`catalyst origin diff <path>`, never a directory), keeping only hunks that exist because of this change; verify `catalyst origin list` is empty
- [x] 3.4 In `business-partner-portal.seed.ts`, `business-partner-portal.navigation.ts` and `business-partner-portal-icons.providers.ts` keep only the extraction-field hunks and revert the rest (design D10); verify with `git diff` that no other module entry changed and the permission names in the seed are unique
- [x] 3.5 Run `pnpm db:generate --name add-extraction-field-dictionary`; review `migration.sql` (one table, the two named indexes, `scope`/`origin` as `varchar`, no `pgEnum`/`CHECK`) and verify `pnpm db:check` exits 0

## 4. Fixed seed data and seeder

- [x] 4.1 Write the failing test `fixed-seed.data.spec.ts` in `backend/src/@app/business-partner-portal/extraction-field/shared/services/`: exact HEADER (16) and LINE (4) code lists, none of the excluded codes, unique literal ids; verify `pnpm --filter aurora-back test src/@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed-seed.data.spec.ts` fails for a missing module
- [x] 4.2 Implement `business-partner-portal-extraction-field-fixed-seed.data.ts` (20 rows, `context: null`, uuidv5 ids from namespace `3eb6ecd7-2f06-4d41-934c-3f813c96982a` and `businessPartnerPortal.extractionField.<SCOPE>.<code>`, each code typed as a key of the generated create input of header/position); verify 4.1 passes and `tsc` rejects a non-Aurora code
- [x] 4.3 Write the failing test `fixed.seeder.spec.ts`: a `CUSTOM`-only table still seeds (gate filters `origin = FIXED`), a `FIXED` row present writes nothing, the 20 rows go in ONE `createBatch` inside ONE transaction; verify it fails
- [x] 4.4 Implement `business-partner-portal-extraction-field-fixed.seeder.ts` (`OnApplicationBootstrap`, gate `getHandler.main({ where: { origin: { eq: 'FIXED' } }, limit: 1 })`, one `DRIZZLE_CONNECTION.transaction`, pattern of `business-partner-portal-payment-method-catalog.seeder.ts`, errors propagate); add its `@rule` citation for the "seed once" rule only if an id exists (ids are assigned later by promote, so none now); verify 4.3 passes

## 5. Custom field reconciliation

- [x] 5.1 Write the failing test `custom-reconciler.service.spec.ts` (port mocked as an object literal): missing definition created with scope (`POSITION` mapped to `LINE`), `origin: CUSTOM`, null context; a key on both entity types yields two rows; stale CUSTOM row deleted; FIXED row never read or deleted; run already in sync writes nothing; writes run inside one transaction; an existing context is never modified; verify it fails
- [x] 5.2 Implement `business-partner-portal-extraction-field-custom-reconciler.service.ts` per D5 (`main()` reading `TOOLS_CUSTOM_FIELD_DEFINITION_READER.listActiveDefinitions` for HEADER and POSITION, diff against `origin = CUSTOM` rows, one transaction with `createBatch` + `delete` by `id in staleIds`; also `OnApplicationBootstrap` calling `main()`); JSDoc cites `@rule BR-TOOLS-CUSTOM-FIELD-001` and `@rule BR-TOOLS-CUSTOM-FIELD-004`; no lock, retry or `ON CONFLICT` (D6); verify 5.1 passes
- [x] 5.3 Write the failing test `custom-field-changed.listener.spec.ts` with a real `EventEmitterModule`: emit each of `tools.customFieldDefinition.created|updated|deleted` and `tools.customFieldGroup.created|updated|deleted` and assert `reconciler.main()` ran once per emit; verify it fails
- [x] 5.4 Implement `business-partner-portal-extraction-field-custom-field-changed.listener.ts` (six stacked `@OnEvent`, payload ignored, no `try/catch`, no import from `@app/tools`); verify 5.3 passes

## 6. Context lookup

- [x] 6.1 Write the failing test `context.service.spec.ts`: query filters by scope and `code in codes`, an unknown code is absent from the map, a `null` context is returned unchanged, empty `codes` returns an empty map without querying; verify it fails
- [x] 6.2 Implement `business-partner-portal-extraction-field-context.service.ts` (`main(scope, origin, codes): Promise<Map<string, string | null>>`, D8); verify 6.1 passes

## 7. Wiring

- [x] 7.1 Add the five new classes to `shared/services/index.ts` and `shared/index.ts` of the dictionary module and register them as providers in the `/* #region customizations */` block of `backend/src/@api/business-partner-portal/business-partner-portal.module.ts`; verify `pnpm --filter aurora-back exec tsc --noEmit` passes and the app boots (`pnpm dev` banner shows no DI error, the dictionary holds 20 FIXED rows)
- [x] 7.2 Run the backend and verify by GraphQL/REST introspection that no create, delete or update-of-identity operation exists for the dictionary and that `updateById` with a new `scope`, `code` or `origin` is rejected

## 8. Frontend

- [x] 8.1 Add en/es i18n for the dictionary fields, enum values (`HEADER`, `LINE`, `FIXED`, `CUSTOM`) and module title under the generated i18n files; verify no missing-key warning in the browser console
- [x] 8.2 Confirm the `business-partner-portal.navigation.ts` entry (kept in 3.4) points to the module; verify the sidebar shows it and the list loads
- [x] 8.3 Verify in the running panel that the dialog edits only `context` (`scope`, `code`, `origin` disabled) and that no create or delete control is shown; save a context and reload to confirm it persists

## 9. Documentation and conventions

- [x] 9.1 Update `blueprint/business-partner-portal/CONTEXT.md` (Spanish prose): a row in the Modules table and a section on the dictionary (content, seed, reconciliation and its triggers, context editing, lookup); verify with `git diff` that no other section changed
- [x] 9.2 Check that every implementation task above that implements an active rule carries its `@rule` JSDoc (5.2 cites the two tools rules; the three new BR-BPP-EXTRACTION-FIELD rules are cited after promote assigns ids); verify with `grep -rn "@rule" backend/src/@app/business-partner-portal/extraction-field/`

## 10. Verification

- [x] 10.1 Run `pnpm --filter aurora-back test src/@app/business-partner-portal/extraction-field/` and verify all new specs pass; then run `src/@app/business-partner-portal/` to check no regression
- [x] 10.2 Run Prettier on the hand-written files of the diff only (not `blueprint/` or `scripts/`) and `pnpm hr:lint-barrels`; verify both exit 0
- [x] 10.3 Run `pnpm --filter aurora-back build` and `pnpm --filter aurora-front build`; verify both succeed
- [x] 10.4 Run `pnpm db:check` and `pnpm br:validate`; verify exit 0 (no drift, no warnings)
- [x] 10.5 SPEC CONFORMITY: in FRESH context, not the implementer, a read-only verifier walks every requirement and scenario of `specs/business-partner-portal-extraction-field-dictionary/spec.md`, classifies each as implemented, partial or missing with file:line and covering test; send any partial or missing item back to implementation before the next gate
- [x] 10.6 SECURITY REVIEW: run `/security-review` over the diff in FRESH context (new permissions in `business-partner-portal.seed.ts` and new `@Auth`-protected GraphQL/REST endpoints); fix confirmed findings before 10.7
- [x] 10.7 FINAL VERIFICATION: run `judgment-day` (two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge) in FRESH context, not the implementer; the judges review test quality (would each new test fail if the logic broke); only then open the PR to `main`

## 11. Closing

- [x] 11.1 After `/opsx:archive`, run `/business-rules:promote` to crystallize the three new `BR-BPP-EXTRACTION-FIELD` rules, then add their `@rule` citations to the reconciler, seeder and data JSDoc and run `pnpm br:validate`
