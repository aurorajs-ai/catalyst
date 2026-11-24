## 1. Schema

- [x] 1.1 Rename `customCode` to `externalId` in the five `blueprint/common/*.aurora.yaml` (`lang`, `country`, `administrative-area-level-1/2/3`), keeping type, length, nullability and index kind, and aligning the description with the `externalId` wording of `support/issue`; verify `grep -n customCode blueprint/common/*.aurora.yaml` returns nothing
- [x] 1.2 Update `blueprint/common/CONTEXT.md` so the field is documented as `externalId`; verify `grep -n -i customCode blueprint/common/CONTEXT.md` returns nothing

## 2. Regeneration

- [x] 2.1 Run `catalyst generate` for the five `common` modules (backend and frontend, with `node <worktree>/packages/cli/bin/run.js`) and verify the generated DTOs, inputs, aggregate, Drizzle schema, columns, forms and i18n keys carry `externalId`
- [x] 2.2 Reconcile every `.origin` left by the regen with the `catalyst-cli` procedure: keep the hunks caused by the rename, restore unrelated drift to `HEAD`; verify `git status --porcelain | grep '\.origin'` returns nothing and the diff contains only rename hunks
- [x] 2.3 Check `frontend/public/i18n/common/{es,en}.json`: the `CustomCode` keys become `ExternalId` with the translated labels («ID externo» / «External ID»); verify `grep -c CustomCode frontend/public/i18n/common/*.json` returns 0 for both files

## 3. Migration

- [x] 3.1 Run `pnpm db:generate --name rename-common-custom-code-to-external-id < /dev/null`, read the printed `missing_hints` JSON, and re-run it with five `rename`/`column` hints (never `create`)
- [x] 3.2 Verify the generated `migration.sql` has five `RENAME COLUMN "custom_code" TO "external_id"` statements and no `DROP COLUMN`; record whether the index names are renamed or dropped and re-created (both keep the data)
- [x] 3.3 Apply it with `pnpm --filter aurora-back db:migrate` and verify with `psql` that the five tables have `external_id`, no `custom_code`, and the same row count and non-null value count as before

## 4. Hand-written consumers

- [x] 4.1 Rename `customCode` to `externalId` in `backend/src/@aurora/modules/graphql/core.graphql` (`CoreLang`) and regenerate `@api/graphql.ts` by booting the backend with `GRAPHQL_CREATE_DEFINITIONS=true`; verify `grep -n customCode backend/src/@api/graphql.ts` returns nothing
- [x] 4.2 Update `backend/src/@aurora/modules/lang/core-langs.ts`, `CommonLangSeeder` and its spec, `common-map-lang-row-to-core-lang.function.ts` and `common-get-langs-from-table.service.spec.ts`; verify `pnpm --filter aurora-back test` passes
- [x] 4.3 Regenerate `frontend/src/app/aurora.types.ts` with `pnpm --filter aurora-front graphql:types`, then update `frontend/src/@aurora/modules/lang/lang.graphql.ts`, `lang.service.spec.ts` and `business-partner-portal/legal-entity/data-access/legal-entity.graphql.ts`; verify `npx ng test --include='src/@aurora/modules/lang/**/*.spec.ts' --watch=false` from `frontend/` passes
- [x] 4.4 Update `.claude/skills/catalyst-langs/SKILL.md` (the `CoreLang` shape list) and invoke `catalyst-update-skill-registry`; verify `grep -n customCode .claude/skills/catalyst-langs/SKILL.md` returns nothing

## 5. Verification

- [x] 5.1 Verify `grep -rn customCode backend/src frontend/src` returns nothing, and `tsc --noEmit` passes in `backend/` and `frontend/`
- [x] 5.2 Run `pnpm format` over the touched workspaces and `pnpm hr:lint-barrels`; verify both exit 0 with no new diff from the formatter
- [x] 5.3 Open the five `common` admin screens in `es` and `en` and verify the list column and the form field show the translated `externalId` label and the migrated values
- [x] 5.4 SPEC CONFORMITY — the change has no delta specs (`skip_specs: true`), so a READ-ONLY verifier in FRESH context walks the five acceptance criteria of T-191 and the What Changes list of `proposal.md`, classifying each item as implemented, partial or missing with file:line evidence; any partial or missing item goes back to implementation before 5.5
- [x] 5.5 FINAL VERIFICATION — one blind `judgment-day` judge in FRESH context (Medium) over the full diff; fix verified findings before the PR
- [x] 5.6 Regenerate the packager mirror with `node scripts/packager/publish.mjs` and verify `git status --porcelain -- packages/cli/src/templates` shows only the mirrored copies of the files touched above
