# Tasks

## 1. Failing acceptance tests first

- [x] 1.1 In `backend/test/acceptance/tools/table-view.e2e-spec.ts`, add tests that the eight GraphQL fields (`toolsPaginateTableViews`, `toolsGetTableViews`, `toolsFindTableView`, `toolsFindTableViewById`, `toolsCountTableView`, `toolsMaxTableView`, `toolsMinTableView`, `toolsSumTableView`) are rejected as unknown fields and that `POST /tools/table-views/paginate`, `POST /tools/table-views/get`, `POST /tools/table-view/find`, `POST /tools/table-view/find/<id>` and `POST /tools/table-view/{count,max,min,sum}` answer 404 (spec: "Views have no administration screen and no generic read API"); run `pnpm --filter aurora-back exec vitest run --config ./vitest.config.e2e.ts test/acceptance/tools/table-view.e2e-spec.ts` and verify they FAIL against the current code
- [x] 1.2 In the same suite, add the migration test of design.md D6.2 (raw-SQL setup of the six names plus `share` and role assignments to `get` and `share`; run the parsed `-- @up` of `backend/src/database/migrations/0006_delete_tools_table_view_crud_permissions.sql` in a transaction; assert the six names and their pivot rows are gone, `share` and its assignment remain; run again without error; the whole body inside one transaction that always rolls back); verify it FAILS because the file does not exist yet

## 2. Schema and regeneration

- [x] 2.1 Edit `blueprint/tools/table-view.module.yaml`: add the layer-qualified `excludedOperations` entries of design.md D1 (never the `app` layer) and rewrite the module `description` so it no longer mentions an administration screen; verify `catalyst generate` loads it without a schema error in 2.2
- [x] 2.2 Run `pnpm --dir packages/cli install` (once per worktree) and `pnpm cli:build`, then `catalyst generate back module --name=tools/table-view --force` and `catalyst generate front module --name=tools/table-view --force`; verify the closing line and `git status`
- [x] 2.3 Reconcile every `.origin` one file at a time per `.claude/skills/catalyst-cli/SKILL.md` (`catalyst origin diff <path>`; adopt only hunks that drop the excluded operations, reject drift); revert `tools.seed.ts`, `tools.navigation.ts` and `tools-icons.providers.ts` hunks that do not belong to this change; verify `catalyst origin list` is empty
- [x] 2.4 Delete the files the regen no longer emits but left on disk (design.md D2 list, confirmed against `git status`): the eight read controllers and eight read resolvers under `backend/src/@api/tools/table-view/`, and `table-view-list.component.ts` / `table-view-detail.component.ts`; verify `rg "toolsPaginateTableViews|TableViewListComponent|tableViewListResolver" backend/src frontend/src` finds only regenerated type files that 2.5 refreshes
- [x] 2.5 Run `pnpm back:graphql:types` and `pnpm front:graphql:types`; verify `backend/src/@api/graphql.ts` and `frontend/src/app/aurora.types.ts` no longer declare the eight fields, and that `frontend/.../tools/tools.routes.ts` has no `table-view` route nor `tableViewListResolver` import
- [x] 2.6 Verify 1.1 now PASSES with the e2e command of 1.1, and that `pnpm --filter aurora-back exec tsc --noEmit -p tsconfig.json` and `pnpm --filter aurora-front exec ng build` succeed

## 3. Permissions: seed and data migration

- [x] 3.1 Remove `tools.tableView.get`, `create`, `update`, `upsert` and `delete` from `/* #region tools.tableView */` in `backend/src/@app/tools/tools.seed.ts`, keeping `tools.tableView.share`; verify the existing e2e `'seeds the tools.tableView.share permission at boot (task 4.4)'` still passes
- [x] 3.2 Create `backend/src/database/migrations/0006_delete_tools_table_view_crud_permissions.sql` with the SQL of design.md D4 (delete by name, pivot rows first, `-- @down` a no-op `SELECT 1;`, no delimiter text inside comments); verify 1.2 now PASSES
- [x] 3.3 Add `src/database/migrations/0006_delete_tools_table_view_crud_permissions.sql` to `backend.paths` of `blueprint/packages/tools.yaml`; verify `pnpm cli:test` (manifest validation) passes

## 4. Documentation

- [x] 4.1 Update `backend/.claude/skills/catalyst-tools/SKILL.md` § table-view ("The generated writes are excluded; the administration screen only reads (`tools.tableView.get`)") and the `table-view` row of `blueprint/tools/CONTEXT.md` to the present state: no administration screen, no generic read API, the only module permission is `tools.tableView.share`, and the migration that removes the old rows; verify `rg -n "administration screen|tools.tableView.get" backend/.claude/skills/catalyst-tools/SKILL.md blueprint/tools/CONTEXT.md` returns nothing stale
- [x] 4.2 Regenerate `.claude/skills/REGISTRY.md` following `.claude/skills/catalyst-update-skill-registry/SKILL.md`; verify `pnpm test:skills-index` passes

## 5. Package mirror and CI gates

- [x] 5.1 Run `node scripts/packager/publish.mjs`; verify the mirror under `packages/cli/src/templates/` carries the new YAML, seed, migration and `tools.routes.ts`, no longer carries the deleted controllers, resolvers and components, and `git status --porcelain -- packages/cli/src/templates/{backend,frontend,monorepo}` shows only those expected changes
- [x] 5.2 (2 unit failures in src/@config/drizzle, same on origin/main sources) Run `pnpm test:packager`, `pnpm cli:test`, `pnpm br:generate && pnpm br:validate` and `pnpm --filter aurora-back test` (unit); verify all pass

## 6. Verification

- [ ] 6.1 SPEC CONFORMITY: in FRESH context, a read-only verifier (Read/Grep/Glob plus Bash for the scoped e2e command) walks every requirement and scenario of `specs/tools-table-views/spec.md` and classifies each as implemented, partial or missing with file:line and covering test; partial or missing items return to their group before 6.2
- [ ] 6.2 SECURITY REVIEW: run `/security-review` over the change's diff in FRESH context (it removes public endpoints and `@Auth` permissions and adds a data migration on `iam_permission`); fix confirmed findings before 6.3
- [ ] 6.3 FINAL verification: `judgment-day` in FRESH context with two blind judges (the change crosses an authorization and data boundary), orchestrator verifies every severe finding, fix, one scoped re-judge; add `/code-review high` because the diff touches `packages/`

## Workflow follow-up

- After archive: BR-TOOLS-TABLE-VIEW-001 is `mantiene` only, so `/business-rules:promote` records `sin cambios` in T-495.
- After archive: the change touches `packages/cli/` and `.claude/`, so document it with `catalyst-docs-from-spec` and record the docs PR (or `sin cambios`) in T-495.
- On each deployed environment: activate `delete_tools_table_view_crud_permissions` and run `POST /tools/migration/run-scripts`.
