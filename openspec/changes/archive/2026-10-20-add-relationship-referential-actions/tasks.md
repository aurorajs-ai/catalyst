## 1. Setup

- [x] 1.1 In the worktree: `bash scripts/worktree-link.sh`, `pnpm install`, `pnpm --dir packages/cli install`, `pnpm cli:build`. Verify: `pnpm --dir packages/cli test test/codegen/backend/drizzle-schema-template.test.ts` is green before any change (baseline).

## 2. Generator: model, action map, template (D1, D2)

- [x] 2.1 Write FAILING tests first. Add the fixture `packages/cli/test/codegen/backend/__fixtures__/blueprint/iam/referential-actions-sample.aurora.yaml` (both actions; only `onDelete: set-null`; self-reference with `onDelete: set-null`; `avoidConstraint: true` + `onDelete: cascade`; a many-to-many whose pivot columns declare `avoidConstraint: false` + both `cascade`) and a new `describe` beside `composite primary key (pivot module)` in `drizzle-schema-template.test.ts` asserting each exact column line, the pivot's unchanged `primaryKey({ columns })`, and the throw for an inline schema with `onDelete: 'delete'`. Verify: `pnpm --dir packages/cli test test/codegen/backend/drizzle-schema-template.test.ts` fails on the new cases only.
- [x] 2.2 Add `REFERENTIAL_ACTION` + `ReferentialAction` to `packages/cli/src/generator/domain/config.ts`, `onDelete?` / `onUpdate?` with JSDoc to `PropertyRelationship` (`model.ts`), and `getReferenceActionsProperty` to `property-mappers.ts` (throws on an unknown value naming the property and the five values). Append its result inside both `.references(` calls of `…/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__.schema.ts.eta` (eta-templating rules: `/* */` comments in JS blocks). Verify: the 2.1 cases pass and the pre-existing ones (`:101-103`, `:121-124`) pass unchanged.
- [x] 2.3 Run the whole CLI suite: `pnpm cli:test`. Verify: exit 0 (no other template output changed).

## 3. Generator: Sheets sync (D3)

- [x] 3.1 Write a FAILING case in `packages/cli/test/sheets/sync/diff-engine.test.ts` beside "ignores traversableInTenantScope inside the relationship": a YAML relationship with `onDelete: cascade, onUpdate: cascade` vs the same property from the sheet without them reports no change. Verify: `pnpm --dir packages/cli test test/sheets/sync/diff-engine.test.ts` fails on it.
- [x] 3.2 Add both keys to `AuroraRelationship` (`sheets/domain/types.ts`) and to `SHEET_BLIND_NESTED_KEYS.relationship` (`sheets/sync/diff-engine.ts`), updating its comment. Verify: 3.1 passes.

## 4. JSON Schema — repository `aurora-json-schema`, separate PR (D4)

- [x] 4.1 In `/Users/carlos/Projects/aurora/aurora-json-schema`, branch `task/T-297` from `main`: add the negative fixture (`negative_test/aurora-2.0/`, `onDelete: delete`) and a positive fixture (`test/aurora-2.0/`, both keys) with the schema pragma line. Verify: the negative fixture is currently rejected for the wrong reason (unknown key), the positive one fails.
- [x] 4.2 Add `onDelete` and `onUpdate` to `relationshipDefinition` in `aurora-2.0.json` beside `avoidConstraint` (string enum of the five values, description per the `backend-module-generator` delta). Do not run Prettier over the file. Verify: `npm test` in that repo exits 0, the positive fixture validates and the negative one fails on the enum.
- [x] 4.3 Open the PR to `main` of `aurora-json-schema` (Spanish title and body, conventional commit, references T-297). Verify: `GITHUB_TOKEN= gh pr view` in that repo shows it open.

## 5. Backend e2e first (D9)

- [x] 5.1 Write `backend/test/acceptance/iam/iam-permission-role-cascade.e2e-spec.ts`: owns a fixture permission and role keyed to per-run ids, links them, deletes the permission through `iamDeletePermissionById` with the shared admin bearer, reads `iam_permission_role` through `DRIZZLE_CONNECTION`, and removes its fixtures in `afterAll`. Verify (main session, shared DB): `pnpm --filter aurora-back test:e2e test/acceptance/iam/iam-permission-role-cascade.e2e-spec.ts` FAILS because the row remains.

## 6. Migrations, YAML, regeneration (D5, D8)

- [x] 6.1 BEFORE touching any YAML or `*.schema.ts`: `pnpm db:generate --name purge-iam-pivot-orphans --custom`; fill `migration.sql` with the four `DELETE … WHERE NOT EXISTS` statements (one per pivot column), `--> statement-breakpoint` between them, and a header comment with the counts measured on 2026-10-20. Verify: the new folder's `snapshot.json` chains to the previous one and `pnpm db:check` exits 0.
- [x] 6.2 Set `avoidConstraint: false`, `onDelete: cascade`, `onUpdate: cascade` on both columns of the `permission-role` pivot in `blueprint/iam/permission.aurora.yaml` and `blueprint/iam/role.aurora.yaml`, and of the `tenant-account` pivot in `blueprint/iam/account.aurora.yaml` and `blueprint/iam/tenant.aurora.yaml`. Verify: a YAML load + deep-equal of the four pivot `relationship` blocks shows each pair identical.
- [x] 6.3 Regenerate with the worktree CLI: `node <worktree>/packages/cli/bin/run.js generate back module --name=iam/permission --force --noGraphQLTypes`, then `--name=iam/account`. Accept the `.origin` of `iam-drizzle-permission-role.schema.ts` and `iam-drizzle-tenant-account.schema.ts` only (`catalyst origin accept <file>`), reject every other `.origin`, revert BC-scope files the regen rewrote. Verify: `git diff` limited to the two schema files, each column now `.references(() => …Table.id, { onDelete: 'cascade', onUpdate: 'cascade' })`, `catalyst origin list` empty.
- [x] 6.4 `pnpm db:generate --name add-iam-pivot-foreign-keys`. Verify: zero hints; `migration.sql` holds exactly four `ADD CONSTRAINT … ON DELETE cascade ON UPDATE cascade`, names under 63 characters; `pnpm db:check` exits 0.
- [x] 6.5 Boot the backend once from the worktree (`pnpm dev` or `pnpm db:migrate`) to apply both migrations on the development database. Verify with `pnpm db:query`: the four constraints exist in `pg_constraint` with `confdeltype = 'c'` and `confupdtype = 'c'`; the orphan counts of both pivots (both columns) are zero; `iam_permission_role` has 971 rows and `iam_tenant_account` 29 (± rows written since 2026-10-20).
- [x] 6.6 Re-run the e2e of 5.1. Verify: green.

## 7. Comments, guards and mirror (D7, D10)

- [x] 7.1 Rewrite the "no FK" comments listed in design D7 (`iam-create-role.handler.ts:32-36` and `:46-49`, `iam-update-role-by-id.handler.ts:109-111`, both specs) so they state the FK on `iam_permission_role` and keep the "no FK" statement only for `iam_role_account`; keep both guards and keep or add `@rule BR-IAM-ROLE-003` in each touched function's JSDoc. Verify: `grep -rn "no FK" backend/src/@app/iam/role` mentions only `iam_role_account`; `pnpm --filter aurora-back test src/@app/iam/role/` is green.
- [x] 7.2 After T-296 merges: rebase on `main`, apply the same comment fix to `backend/src/@app/iam/permission-role/application/create/iam-create-permissions-roles.handler.ts` (with `@rule BR-IAM-ROLE-003`). Verify: `pnpm --filter aurora-back test src/@app/iam/permission-role/` is green.
- [x] 7.3 Add a short "Relationship referential actions: `onDelete` / `onUpdate`" section to `.claude/skills/catalyst-schema/types-reference.md` beside the `traversableInTenantScope` one (values, `avoidConstraint: false` only, never inferred). Verify: the section exists; no `SKILL.md` changed, so no registry regeneration is needed.
- [x] 7.4 Regenerate the packager mirror last: `node scripts/packager/publish.mjs`. Verify: the mirrored pivot schemas and handler/spec comments under `packages/cli/src/templates/backend/packages/iam/` match `backend/`, and `pnpm test:packager` exits 0.

## 8. Verification gates

- [x] 8.1 Scoped suites: `pnpm --dir packages/cli test test/codegen/backend/drizzle-schema-template.test.ts` (the Backlog command), `pnpm cli:test`, `pnpm --filter aurora-back test src/@app/iam/`, `pnpm --filter aurora-back test src/@bridges/iam/`. Verify: all exit 0.
- [x] 8.2 SPEC CONFORMITY, in FRESH context and NOT by the implementer: a read-only verifier (Read/Grep/Glob plus Bash for scoped tests and `pnpm db:query`, never edits) walks EVERY requirement and scenario of the three delta specs (`backend-module-generator`, `drizzle-codegen-schema`, `iam-pivot-referential-integrity`) and classifies each as implemented, partial or missing with file:line and the covering test or query; it also checks the seven T-297 acceptance criteria. Checked boxes in this file do not count as evidence. Partial or missing items go back to implementation before 8.3.
- [x] 8.3 `/security-review` over the diff in FRESH context, NOT by the implementer (IAM permission/role wiring, BR-IAM-ROLE-003 guards, raw purge SQL). Fix confirmed findings before 8.4. Verify: no confirmed finding remains, each fixed one has its test.
- [x] 8.4 FINAL verification: `judgment-day` (two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge) in FRESH context, NOT by the implementer, plus `/code-review high` (the diff touches `packages/`); the judges ask of each new test "would it fail if the logic broke?". Verify: no unresolved verified finding.

## 9. Close

- [x] 9.1 Prettier and barrels lint on the diff (Backlog DoD #2): Prettier check on the touched files of `backend/` and `packages/cli/` only (`blueprint/` and `scripts/` are outside the Prettier workspaces), `pnpm hr:lint-barrels`, `pnpm back:lint`. Verify: all exit 0, or any failure is shown to fail identically on `main`.
- [x] 9.2 Tick each T-297 acceptance criterion with its evidence BEFORE the PR (`backlog task edit T-297 --check-ac <n>`): #1 (2.2, 4.2), #2 (2.1, 2.2), #3 (2.1), #4 (6.2), #5 (6.1, 6.4, 6.5), #6 (5.1, 6.6), #7 (7.1, 7.4). Verify: `backlog task view T-297 --plain` shows every criterion checked.
- [x] 9.3 Open the PR to `main` from `task/T-297`: Spanish title and body, conventional commits, no AI attribution, referencing T-297, this change and the `aurora-json-schema` PR of 4.3. Verify: `GITHUB_TOKEN= gh pr view` shows it open against `main`.
- [x] 9.4 `/opsx:archive` the change. Verify: the change directory moves to `openspec/changes/archive/` and the main specs are synced.
- [x] 9.5 `/business-rules:promote` for the archived change: derogate BR-IAM-ROLE-003 and write its successor from the merged (post-T-296) text — same cases, the unknown-id rejection justified as returning the domain error before the FK, the leftover-rows assumption narrowed to `iam_role_account` — then replace every `@rule BR-IAM-ROLE-003` citation with the successor id. Verify: `pnpm br:generate` and `pnpm br:validate` exit 0 and `grep -rn "@rule BR-IAM-ROLE-003" backend/src` returns nothing.
