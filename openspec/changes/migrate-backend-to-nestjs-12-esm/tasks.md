**Branch:** `task/T-174`, one PR to `main`. Work in the worktree, never in the main checkout.

**TDD applies to the two bodies of hand-written logic in this change** — the codemod (`pnpm test:esm-specifiers`), and `importManager` plus the backend `.eta` templates (`pnpm cli:test`) — plus the `lint-barrels.ts` repair (`pnpm test:catalog`). Each is a red → green pair: write the failing test, RUN it, SEE it fail, then implement. A test that passes whether or not the logic exists is a defect, not a tick. The 2,715 `@aurora-catalyst-generated` files in `backend/src` are exempt: their shape is tested at the `.eta` level.

**Supervised-only paths.** Every task marked **[SUPERVISED]** touches `packages/core-back/` and is refused on both dispatch lanes (`SUPERVISED_ONLY_PATHS`, `scripts/backlog/guards.ts`). They run in an interactive session with a person present. No task may be split to move that work past the guard.

**`packages/cli` is not a workspace member.** Run `pnpm --dir packages/cli install` once in this worktree before the first `pnpm cli:test` / `pnpm cli:build`.

## 1. Baselines and early measurements (nothing is edited)

- [x] 1.1 Record the Nest 11 unit baselines: `pnpm --filter aurora-back test` and `pnpm --filter @aurorajs.dev/core-back test`. Verify the counts are 243 suites / 2150 tests and 61 suites / 1012 tests, and save the two summary lines for the PR.
- [x] 1.2 Record the Nest 11 **e2e** baseline: `pnpm --filter aurora-back test:e2e` against a reachable dev database. The spike's 228/232 was never compared to anything — this task creates the number the migration is judged against, including which suites fail today and why.
- [x] 1.3 Record the barrels baseline: `pnpm hr:lint-barrels`, and capture the count of specifiers it RESOLVES under `backend/src`. Measured: the run exits 2 today (informational findings), and resolves 11,075 of 17,493 specifiers over 3,452 files. Task 10.6 compares against BOTH numbers — the exit code and the resolved count.
- [x] 1.4 MEASURE — TypeScript 6 against the real code: install `typescript@6` beside the current toolchain and run `tsc --noEmit` over `backend` and over `packages/core-back`. Verify by listing the error classes and their counts. A non-mechanical error class STOPS and goes to the owner.
- [x] 1.5 MEASURE — Vitest against a representative slice: convert one handler suite, one dual-context guard suite, one suite using fake timers, one using `jest.requireActual`, and one e2e file onto Vitest in a throwaway branch. Verify each one passes and that constructor injection still resolves. A Jest API with no mechanical equivalent STOPS and goes to the owner.
- [x] 1.6 MEASURE — `oxlint --type-aware` on the real code: run it over `backend/src` and `packages/core-back/src` before any change and count findings by rule. Verify by producing the per-rule table. The fix-now vs disable-with-reason split is the owner's decision, not the implementer's.
- [x] 1.7 MEASURE — the non-`nest` entry points under `"type": "module"`: on a throwaway copy of `backend/package.json` with only `"type": "module"` added, run `nest start --watch`, `start:repl`, `ts-node generate-typings` and the two READ-ONLY `tsx scripts/db/*.ts` scripts (`db:check`, `db:query`; `db:generate` and `db:migrate` write and are not run against the shared dev database — they share the same `__dirname` line, see 8.2). Verify each either starts or fails with a named cause. An entry point needing more than a mechanical fix STOPS and goes to the owner.
- [x] 1.8 MEASURE — the CommonJS-era dependencies under native ESM: a throwaway ESM script that imports `pdfmake`, `graphql-upload`, the dayjs plugins used in `main.ts:6-12`, `lodash`, the `nestjs-i18n` loaders and the `@nestjs-modules/mailer` adapters exactly as the application does, and exercises one real call of each (render a one-page PDF, resolve one i18n key, build one mail adapter). Verify each import and call succeeds. A package with no working ESM entry point STOPS and goes to the owner — no shim is proposed from here.
- [x] 1.9 MEASURE — the scaffold's core-back dependency: read `packages/cli/src/templates/backend/application/package.json` and verify whether `@aurorajs.dev/core-back` is pinned by version or carried as a workspace reference. If it is pinned, the publish of 4.0.0 must be sequenced against the merge — take that sequence to the owner.
- [x] 1.10 Write the nine measurements above into a single note in the PR draft. Verify every UNMEASURED item of `design.md`'s risk table now has a measured answer or an owner decision recorded against it.

## 2. Tooling first: CLI 12 + TypeScript 6 on a still-CommonJS app

- [x] 2.1 Bump `@nestjs/cli` to `^12.0.3`, `@nestjs/schematics` to `^12.0.3` and `typescript` to `^6.0.2` in `backend/package.json`, leaving the Nest runtime at 11 and the app at CommonJS. Verify with `pnpm --filter aurora-back build` (0 errors) and `pnpm --filter aurora-back test` (baseline counts from 1.1).
- [x] 2.2 **[SUPERVISED]** Bump `typescript` to `^6.0.2` in `packages/core-back/package.json`. Verify with `pnpm core:build` (0 errors) and `pnpm core:test` (61/1012).
- [x] 2.3 Prove the unlock probe P8 predicts: hand-write ONE explicit alias specifier in a backend file (`…/index.js`), build, and boot `node dist/main.js`. Verify the CLI rewrote it and the app started; then revert the single edit. Without this, the sweep in group 6 is blind.
- [x] 2.4 Commit steps 2.1-2.2 as one reviewable unit, then rebase onto `main` and re-run 2.1/2.2's verifications.

## 3. The codemod, built before it is applied (test-first)

- [ ] 3.1 RED — create `scripts/esm-specifiers/rewrite.test.ts` with the cases of the `backend-nestjs-12-esm` delta spec, over fixture trees: a directory target carrying an `index.ts` becomes `/index.js`; a file target becomes `.js`; a bare package specifier is untouched; an already-explicit specifier is untouched; an aliased specifier resolves through the tsconfig `paths` map; an unresolvable specifier FAILS the run and is listed. Add the `test:esm-specifiers` script, run `pnpm test:esm-specifiers` and see them all fail.
- [ ] 3.2 GREEN — implement `scripts/esm-specifiers/rewrite.ts` reading only the tsconfig `paths` map and the file system, with a `--check` mode that exits non-zero when any specifier still needs rewriting. Verify `pnpm test:esm-specifiers` green.
- [ ] 3.3 RED then GREEN — add an idempotence test (running the rewrite twice over the same fixture tree changes nothing on the second pass) and make it pass. Verify `pnpm test:esm-specifiers` green.
- [ ] 3.4 Write `scripts/esm-specifiers/README.md`: what the script rewrites, how to re-run it after a rebase, that it is wired into no hook, and that it must not be generalized into a codemod framework. Verify the file exists and names its expiry condition.
- [ ] 3.5 Add `esm:specifiers` to the root `package.json` and extend `tooling-tests.yml`'s path filter if needed so the new suite runs on a pull request. Verify by reading the workflow's filter against `scripts/esm-specifiers/**`.

## 4. `packages/core-back` to ESM 4.0.0 [SUPERVISED]

- [ ] 4.1 **[SUPERVISED]** RED — add a test under `scripts/` (or extend `scripts/framework-boundary.test.ts`) asserting that `packages/core-back/package.json` declares `"type": "module"`, version `4.0.0`, and an `exports["."]` with no `require` condition. Run `pnpm test:boundary` and see it fail.
- [ ] 4.2 **[SUPERVISED]** GREEN — set `"type": "module"`, `version: 4.0.0`, and `module`/`moduleResolution` to `nodenext` with `resolvePackageJsonExports: true` in `packages/core-back/tsconfig.json`. Verify `pnpm test:boundary` green and `pnpm core:build` failing only on missing import extensions (expected until 4.3).
- [ ] 4.3 **[SUPERVISED]** Rewrite the 429 relative specifiers in `packages/core-back/src` with `pnpm esm:specifiers`. Verify `pnpm core:build` reports 0 errors and `pnpm esm:specifiers --check` exits 0 for that package.
- [ ] 4.4 **[SUPERVISED]** Convert the package's direct imports of CommonJS-era packages (lodash 4, dayjs + plugins 11, uuid 1) to their ESM form, keeping the default-import convention `packages/core-back/CLAUDE.md` documents. Verify `pnpm core:build` 0 errors.
- [ ] 4.5 **[SUPERVISED]** Verify `git ls-files packages/core-back/dist` still returns nothing (HR-ARTIFACTS-001 state 1) and that `prepare` still builds the package.

## 5. Vitest replaces Jest in both packages

- [ ] 5.1 Add `vitest@^4.1.2`, `@vitest/coverage-v8@^4.1.2` and `vite-tsconfig-paths@^5.1.4` to `backend`, create `backend/vitest.config.ts` with `plugins: [tsconfigPaths()]` and `test: { globals: true }`, and rewrite the `test`, `test:watch`, `test:cov`, `test:debug` scripts onto Vitest. Verify `pnpm --filter aurora-back test` starts Vitest and collects the 243 suites (failures expected until 5.4).
- [ ] 5.2 Create `backend/vitest.config.e2e.ts` and point `test:e2e` at it; delete `backend/test/jest-e2e.json`. Verify `pnpm --filter aurora-back test:e2e` collects the e2e files.
- [ ] 5.3 Move the `TZ=Europe/Madrid` pin from `backend/test/jest-global-setup.ts` into Vitest's own setup file and delete the Jest global setup. Verify with a test that reads `process.env.TZ` at module-evaluation time (NOT inside an `it()` — an assignment there is inert) and sees `Europe/Madrid`.
- [ ] 5.4 Move the `uuid`, `mime` and `mime/lite` doubles from `moduleNameMapper` to Vitest `alias`, and convert the 50 `jest.mock` files in `backend/src` and the 20 in `backend/test` to `vi.mock`, keeping `isolate` ON. Verify `pnpm --filter aurora-back test` reaches 243 suites / 2150 tests.
- [ ] 5.5 For each converted suite that mocks a module, break the logic the test covers and confirm the test goes RED, then restore. Verify by listing the suites checked — a tautological test is a finding to fix, not a tick.
- [ ] 5.6 Delete the inline `jest` block from `backend/package.json` and remove `jest`, `ts-jest`, `@types/jest` and `ts-node` (if unused elsewhere) from its dependencies. Verify `pnpm --filter aurora-back test` still green and `pnpm --filter aurora-back build` still 0 errors.
- [ ] 5.7 **[SUPERVISED]** Do the same for `packages/core-back`: `vitest.config.ts`, the `test*` scripts, the 11 `jest.mock` files, and delete the inline `jest` block. Verify `pnpm core:test` reports 61 suites / 1012 tests — the suite that fails 40 suites under Jest today.
- [ ] 5.8 Verify `ALLOWED_TEST_SCRIPT` in `scripts/backlog/guards.ts` still accepts `pnpm --filter aurora-back test` (the script NAME is unchanged, so this is a read-and-confirm, not an edit).
- [ ] 5.9 Update `.github/workflows/core-back-tests.yml` if it names Jest anywhere. Verify by reading the workflow: it must invoke `pnpm --filter @aurorajs.dev/core-back test` and nothing runner-specific.
- [ ] 5.10 Commit groups 3, 4 and 5 as reviewable units, rebase onto `main`, and re-run both suites plus `pnpm test:esm-specifiers`.

## 6. The backend sweep and the generator templates, in one unit (test-first)

- [ ] 6.1 Run `pnpm esm:specifiers` over `backend/src` and `backend/test`. Verify `pnpm --filter aurora-back build` reports 0 errors and `pnpm --filter aurora-back test` holds the baseline counts — the app is still CommonJS at this point, so a regression here is the sweep's, not ESM's.
- [ ] 6.2 Verify `pnpm esm:specifiers --check` exits 0 over the rewritten backend tree.
- [ ] 6.3 `pnpm --dir packages/cli install` once in this worktree. Verify `pnpm cli:test` runs the existing 2,153 tests green before anything is edited.
- [ ] 6.4 RED — update the CLI's Mocha assertions for ONE representative template family (a handler, its service and its barrel) to expect the explicit specifier form. Run `pnpm cli:test` and see exactly those assertions fail.
- [ ] 6.5 GREEN — update that template family's call sites to declare the full specifier (`…/index.js` vs `….js`). Verify `pnpm cli:test` green for that family.
- [ ] 6.6 RED — add a test asserting `importManager` emits each path VERBATIM: given two statements whose paths differ only in suffix, it groups, deduplicates and sorts them and rewrites neither. Run `pnpm cli:test` and see it fail if any inference was introduced.
- [ ] 6.7 GREEN — confirm `importManager` (`packages/cli/src/generator/utils/code-gen.ts:24`) appends nothing, consults no file system and applies no heuristic. Verify `pnpm cli:test` green. If the implementation already satisfies this, the task is the test plus a one-line comment stating the constraint and why (golden rule 1).
- [ ] 6.8 Sweep the remaining call sites across the 89 `.eta` templates under `packages/cli/src/templates/codegen/backend/**` (~490 sites: `it.config.APP_CONTAINER` 319, `AURORA_CORE_BACK` 71, others), updating each family's Mocha expectations first. Verify `pnpm cli:test` green with the full 2,153 tests.
- [ ] 6.9 Update the literal relative re-exports held in templates (`export * from './domain';` → `'./domain/index.js'`). Verify with the template tests that assert those emitted lines.
- [ ] 6.10 Confirm the container constants in `packages/cli/src/generator/domain/config.ts` still name containers only and that `AURORA_CORE_BACK` gained no suffix. Verify by reading the file.
- [ ] 6.11 `pnpm cli:build`, then REGEN PROBE: generate one real module into `backend/` with the freshly built CLI and run `pnpm --filter aurora-back build`. Verify 0 errors with NO hand edit, and that the regen produced no `.origin` whose only difference is a specifier suffix.
- [ ] 6.12 Commit group 6 as one reviewable unit (the checked-in tree and the generator must agree), rebase onto `main`, re-run `pnpm esm:specifiers --check`, `pnpm cli:test` and the backend build.

## 7. The flip: `"type": "module"` + NestJS 12

- [ ] 7.1 Set `"type": "module"` in `backend/package.json` and `module`/`moduleResolution` to `nodenext` with `resolvePackageJsonExports: true` and `target: ES2023` in `backend/tsconfig.json` / `tsconfig.build.json`. Verify `pnpm --filter aurora-back build` reports 0 errors.
- [ ] 7.2 Bump the Nest runtime set to the versions measured in the proposal (`@nestjs/common|core|platform-express|testing|websockets|platform-socket.io` 12.0.3, `@nestjs/graphql` 14.0.1, `@nestjs/apollo` 14.0.1, and the twelve satellite packages). Verify `pnpm --filter aurora-back build` 0 errors and `pnpm --filter aurora-back test` at the baseline counts.
- [ ] 7.3 Boot probe: `node dist/main.js` against a reachable database. Verify the process starts with no `--experimental-*` flag, no `ERR_UNSUPPORTED_DIR_IMPORT` and no `ERR_REQUIRE_ESM`.
- [ ] 7.4 Verify `GRAPHQL_PLAYGROUND` still serves GraphiQL under `@nestjs/apollo@14` (`backend/src/@aurora/modules/graphql/graphql-config.module.ts:22` — `playground` is a deprecated alias the driver still reads). Open the endpoint and confirm.
- [ ] 7.5 Re-run the entry points measured in 1.7 against the REAL manifest: `start:dev`, `start:repl`, `pnpm back:graphql:types`, `pnpm db:check`, `pnpm db:query`. Verify each starts or completes, and that the generated typings file is byte-identical to the committed one.
- [ ] 7.6 Run the e2e suite and compare against the 1.2 baseline. Verify no suite regressed relative to that baseline.

## 8. Delete the CommonJS-era workarounds

- [ ] 8.1 Replace `eval("import('graphql-upload/graphqlUploadExpress.mjs')")` in `backend/src/main.ts:50-52` with a plain dynamic `import(...)`. Verify the build is clean, the boot probe passes, and an upload e2e test still passes.
- [ ] 8.2 Convert the `require('pdfmake')` in `pdfmake-renderer.service.ts:9` and the six `__dirname` uses (`tools-load-procedures.service.ts:44`, `tools-load-migrations.service.ts:47`, `app-version.provider.ts:71`, `pdfmake-renderer.service.ts:48`, `mailer-client.module.ts:27`, `drizzle-migrations.module.ts:39`) and the four in `backend/scripts/db/` (`generate.ts:16`, `check.ts:28`, `migrate.ts:26`, `query.ts:44` — measured in 1.7: `db:check` and `db:query` die with `__dirname is not defined` under `"type": "module"`) to ESM equivalents resolved through `import.meta.url`. Verify each one's own suite passes, plus a real PDF render and a boot that loads the procedures and migrations directories.
- [ ] 8.3 Convert the remaining test-side CommonJS: 8 `require(` in `backend/src` specs, 16 deferred `require()` in `backend/test` e2e specs, 2 `import x = require(...)`, and `__dirname` in 4 specs. Verify both suites green.
- [ ] 8.4 Remove the `jose`/`jwks-rsa` sub-barrel dodges and their explanatory comments across the 93 files that carry one, **checking each against HR-MODGRAPH-001 before deleting it**: a sub-barrel import that exists to keep `AuthenticationModule` out of the chain STAYS. Verify `backend/src/@aurora/modules/authentication/authentication.module.ts` still declares only `PassportModule.register(...)` in `imports`, and that the boot probe passes.
- [ ] 8.5 Delete the `aurora-hub` strategy double that existed only to keep the `jose` chain out of Jest (7 files reference it). Verify those suites pass without it.
- [ ] 8.6 Sweep `backend/src` and `backend/test` for comments describing an ESM or CommonJS workaround and verify every surviving one names a constraint that is still true. A comment that outlived its workaround is deleted.
- [ ] 8.7 Verify with a repository search that `require(`, `import x = require(`, `__dirname` and `__filename` return no matches in `backend/src` and `packages/core-back/src`.

## 9. oxlint replaces ESLint

- [ ] 9.1 Add `oxlint@^1.58.0` and `oxlint-tsgolint@^7.0.2001` to `backend`, write its oxlint configuration carrying over `eslint-plugin-boundaries` via `jsPlugins` with the typescript `import/resolver`, the six element types and the three rule groups from `backend/eslint.config.mjs`, in the CURRENT (non-deprecated) syntax: `dependencies`, `policies`, `partialMatch: false`, tuple selectors, `{{…}}`. Verify `pnpm back:lint` runs and emits no deprecation warning.
- [ ] 9.2 Prove the boundary is enforced, not merely configured: seed a cross-BC import under `backend/src/@app/<bc>/` by ALIAS, run `pnpm back:lint`, confirm it is flagged, then remove it. Repeat with the same dependency written as a RELATIVE path. Verify both are flagged.
- [ ] 9.3 Point `backend`'s `lint` script at oxlint (`oxlint --type-aware src/ test/`), delete `backend/eslint.config.mjs`, and remove ESLint and its plugins from `backend/package.json`. Verify `pnpm back:lint` is clean against the disposition agreed in 1.6.
- [ ] 9.4 **[SUPERVISED]** Do the same for `packages/core-back`, carrying over its `no-restricted-imports` ban on `@app/*`, `@api/*`, `@bridges/*`, `@config/*` and `**/backend/src/**`. Verify by seeding one forbidden import, seeing it flagged, and removing it.
- [ ] 9.5 **[SUPERVISED]** Delete `packages/core-back/eslint.config.mjs` and its ESLint dependencies. Verify `pnpm --filter @aurorajs.dev/core-back lint` clean and `pnpm core:test` still green.

## 10. Repair the harness linter this change breaks (test-first)

- [ ] 10.1 RED — in `scripts/harness-rules/lint-barrels.test.ts`, add the resolution cases of the `barrels-lint-guard` delta: a cross-unit `….service.js` deep path is flagged as HR-BARRELS-004; `@app/iam/tag/index.js` is accepted; `@aurora/modules/authentication/domain/ports/index.js` is accepted; a relative `'….list-config.js'` cross-unit escape is flagged. Run `pnpm test:catalog` and see them fail — today `resolveWithExtensions` resolves none of them and `classify` fails open.
- [ ] 10.2 GREEN — extend `resolveWithExtensions` (or `resolveSpecifier`) with the `.js` → `.ts` and `/index.js` → `/index.ts` mapping, the same one `scripts/packager/monorepo-script-paths.test.mjs` applies to the template tree. Verify `pnpm test:catalog` green with the pre-existing cases untouched.
- [ ] 10.3 RED — add the structural cases: `export * from './adapters/index.js'` and `export * from './adapters/<x>.adapter.js'` in a `@bridges/<bc>/<module>/index.ts` are 002-A violations; `export * from './adapters/validate-redirect-uri.js'` is NOT; an import of `@bridges/iam/permission/adapters/index.js` from `@app/<bc>` is a 002-B violation and the same import from a composition root is not. Run `pnpm test:catalog` and see them fail.
- [ ] 10.4 GREEN — widen the literal patterns in `checkAdapterLeakInBarrel` and `checkAdaptersImportOutsideCompositionRoots` to admit the explicit form while keeping the pure-helper exemption. Verify `pnpm test:catalog` green.
- [ ] 10.5 RED then GREEN — extend `MOCK_RE` to cover `vi.mock(` alongside `jest.mock(`, with tests for both spellings and for a barrel mock under each. Verify `pnpm test:catalog` green, and confirm the frontend's 12 pre-existing `vi.mock` files are now scanned.
- [ ] 10.6 Run `pnpm hr:lint-barrels` over the migrated repository and compare the RESOLVED-specifier count under `backend/src` against the 1.3 baseline. Verify the counts match — an exit 0 with a collapsed count is a silent gate, not a pass.
- [ ] 10.7 Prove the repaired gate can fail: seed one cross-unit deep-path import in explicit form, run `pnpm hr:lint-barrels`, confirm it is reported with the right rule id, then remove it.

## 11. Documentation, skills and the mirror

- [ ] 11.1 Rewrite `backend/.claude/skills/catalyst-backend-testing/SKILL.md` onto Vitest (14 Jest references): `vi.mock`/`vi.fn`/`vi.spyOn`, the isolation constraint, the TZ pin's new home, and the unchanged `dPermissions.all` and `HandlerMeta` patterns. Verify by reading it against a real converted suite from group 4 — every code block must match code that exists.
- [ ] 11.2 Correct the incidental Jest references in `backend/.claude/skills/catalyst-provider-composition/SKILL.md` (8), `catalyst-project-structure/SKILL.md` (8) and `catalyst-cross-bounded-context-ports/SKILL.md` (1). Verify with a search that no `jest` remains in `backend/.claude/skills/`.
- [ ] 11.3 Add the explicit-specifier convention to `backend/.claude/skills/catalyst-project-structure/SKILL.md` — the file an agent reads before creating any file under `backend/src/@(api|app|aurora|bridges)/`. Verify it states the barrel (`/index.js`) versus file (`.js`) rule with one example of each.
- [ ] 11.4 Correct the Jest references in `.claude/skills/catalyst-backlog/SKILL.md` (5) and `.claude/skills/catalyst-backlog/worker-system-prompt.md` (2). Verify the default backend `Test command:` they recommend is still `pnpm --filter aurora-back test`.
- [ ] 11.5 Update `backend/CLAUDE.md` and `packages/core-back/CLAUDE.md` to the present state: module system, build, test runner, linter, the import convention, and core-back's version. Both must read as a snapshot of what IS — no before/after narrative. **[SUPERVISED]** for the core-back file.
- [ ] 11.6 Invoke `.claude/skills/catalyst-update-skill-registry/SKILL.md` to regenerate `.claude/skills/REGISTRY.md` after 11.1-11.4. Verify `pnpm test:skills-index` passes and the registry lists every SKILL.md that exists.
- [ ] 11.7 Regenerate the packager mirror with `node scripts/packager/monorepo.mjs`, last, because it mirrors everything above it. Verify `pnpm test:packager` passes and that a local run of the drift check finds no difference.
- [ ] 11.8 Sweep every line added by this change for review-provenance language — "round N", "finding 7", "as the judge noted" — in code comments, test titles, skill text and commit messages. Verify with a search over the branch diff that none survives.

## 12. Verification gates

- [ ] 12.1 SPEC CONFORMITY — in FRESH context, with a READ-ONLY verifier (Read/Grep/Glob plus Bash for scoped commands, never editing), walk EVERY requirement and scenario of the three delta specs under `openspec/changes/migrate-backend-to-nestjs-12-esm/specs/` and classify each as implemented, partial or missing, citing `file:line` and the covering test or command output. Checked boxes above are self-reported and are NOT evidence. Any partial or missing requirement goes back to implementation before 12.3 runs.
- [ ] 12.2 Assemble the PR evidence block from `design.md`'s verification table: backend build, backend unit (243/2150), backend e2e against the 1.2 baseline, core-back build and unit (61/1012), both lints plus the seeded cross-BC import, the boot probe, `pnpm hr:lint-barrels` with its resolved count, the regen probe, and `pnpm esm:specifiers --check`. Verify every row has real command output behind it — no CI job runs the backend suite on a pull request, so this block is the only verification a reviewer gets.
- [ ] 12.3 `/security-review` in FRESH context over the change's diff. The diff touches `backend/src/@app/o-auth/**`, `backend/src/@app/iam/**` and the authentication guards under `backend/src/@aurora/modules/authentication/**` (specifier rewrites, the `jose`/`jwks-rsa` workaround removals and the deleted strategy double), so the gate fires regardless of tier. Fix confirmed findings before 12.4.
- [ ] 12.4 `judgment-day` with TWO blind judges in FRESH context; the orchestrator verifies every severe finding against the code before any fix, applies only the verified ones, then runs ONE scoped re-judge over the fixed hunks. Verify each judge's verdict is recorded.
- [ ] 12.5 `/code-review high` in FRESH context — this change runs in Framework mode (it touches `packages/cli/` and `packages/core-back/`). Fix confirmed findings.
- [ ] 12.6 Re-run 12.2's full evidence block after the fixes from 12.3-12.5. Verify every row is still green; a fix that was not re-verified is not a fix.

## 13. Close

- [ ] 13.1 Final rebase onto `main`, then: `pnpm esm:specifiers --check`, both builds, both suites, both lints, `pnpm hr:lint-barrels`, `pnpm cli:test`, `pnpm test:catalog`, `pnpm test:packager`. Verify all green — a rebase that is not followed by this sequence has not been verified.
- [ ] 13.2 Regenerate the packager mirror once more after the final rebase (`node scripts/packager/monorepo.mjs`) and verify `cli-template-drift-check` would pass. The mirror is regenerated before every push, never hand-edited.
- [ ] 13.3 `openspec validate "migrate-backend-to-nestjs-12-esm" --strict` clean.
- [ ] 13.4 Tick EVERY acceptance criterion of Backlog task **T-174**, each with its evidence (command plus output, or `file:line`). No criterion is ticked on a self-report. This is an interactive session, so no automated acceptance gate stands behind it — the tick is the implementer's, and it happens BEFORE the PR is opened.
- [ ] 13.5 Open the PR to `main` with its title, body, acceptance criteria and closing summary **in Spanish** (`Test command:` and `Files to touch:` are not translated). Conventional commits, no AI attribution anywhere in the commits or the PR footer. Attach the 12.2 evidence block, and state plainly that no CI job runs the backend suite on a pull request.
- [ ] 13.6 After the PR is merged and the change is archived with `/opsx:archive`, verify no `/business-rules:promote` run is needed: `proposal.md`'s "Business rules affected" section declares `None`, so the catalog has nothing to crystallize.
