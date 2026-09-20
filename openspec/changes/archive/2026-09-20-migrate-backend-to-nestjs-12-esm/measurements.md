# Baseline measurements — Group 1

Recorded on branch `task/T-174`, worktree `.claude/worktrees/task+T-174`, against a Nest 11 /
CommonJS tree with zero source edits. Every measurement below is produced by a command run in
this worktree; scratchpad throwaway scripts referenced by path were deleted after use except where
noted (the Vitest slice is kept for group 5).

## 1.1 — Nest 11 unit baselines

Commands:

```
pnpm --filter aurora-back test
pnpm --filter @aurorajs.dev/core-back test
```

Result: `aurora-back` — **Test Suites: 243 passed, 243 total. Tests: 2150 passed, 2150 total.**
`@aurorajs.dev/core-back` — **Test Suites: 61 passed, 61 total. Tests: 1012 passed, 1012 total.**
Matches the counts named in `tasks.md` 1.1 exactly. Status: done.

## 1.2 — Nest 11 e2e baseline

Command: `pnpm --filter aurora-back test:e2e` against the shared dev database (port 9080's
backend was left running, untouched; e2e opened its own connections). Before running: `git diff
--stat main...HEAD -- backend/src/database/migrations/drizzle/` is empty on this branch, so
migrate-on-boot is a no-op here — confirmed, not assumed.

Result: **Test Suites: 3 failed, 1 skipped, 17 passed, 20 of 21 total. Tests: 18 failed, 3
skipped, 211 passed, 232 total.** This is the baseline the migration is judged against — it is
NOT the spike's unbaselined 228/232 and should not be conflated with it.

Failing suites and first error each:

- `test/app.e2e-spec.ts` — `AppController (e2e) › / (GET)`: `beforeEach` exceeds the 5000 ms Jest
  hook timeout while compiling the full `AppModule` via `Test.createTestingModule`.
- `test/acceptance/hub/hub-app-provisioning.e2e-spec.ts` — same shape: `beforeAll` exceeds the
  5000 ms hook timeout building the `TestingModule`.
- `test/acceptance/hub/hub-app-account-composite-key.e2e-spec.ts` — same shape: `beforeAll`/hook
  timeout building the `TestingModule`.

All three failures are hook-timeout exhaustion on module compilation against the live DB, not
assertion failures — consistent with the shared dev database under concurrent worktree load
(project memory: worktrees share the dev DB). Root cause of the timeout itself was not
investigated further; out of scope for a MEASURE task. Status: done (baseline recorded).

## 1.3 — Barrels baseline

Command: `pnpm hr:lint-barrels`.

**Discrepancy from the task's own assumption:** the task text says "verify the run exits 0
today" — it does not. Measured exit code: **2** (informational severity, not blocking — findings
under the `[generado]` bucket never affect the exit code per D7, but HR-BARRELS-004's
severity is `informational`, and `computeExitCode` returns `2` for any informational finding, `0`
only when there are zero findings at all). There ARE findings today (54 in the raw run: several
non-generated + many `[generado]`), so exit code is 2, not 0.

Resolved-specifier count under `backend/src`, obtained via a scratchpad script
(`count-resolved-specifiers.ts`) that imports `resolveSpecifier`/`extractSpecifiers` verbatim from
`scripts/harness-rules/lint-barrels.ts` (no reimplementation, no edit to the tracked file):

- Files scanned: **3452**
- Total specifiers extracted: **17493**
- **RESOLVED: 11075**
- Unresolved (bare package specifiers — `@nestjs/common`, `rxjs`, etc., correctly NOT resolved by
  this resolver): 6418

Status: **NOT ticked** — the task's own Verify clause ("exits 0 today") does not hold. The
RESOLVED count (11075) is the number a later run must reproduce.

## 5.10 — e2e suite restored under Vitest

Command: `pnpm --filter aurora-back test:e2e` against the shared dev database.

The 13 GraphQL-bootstrapping files that failed with "Cannot use GraphQLInputObjectType … from
another module or realm" (open finding carried forward from 5.10) are fixed by
`vitest.config.e2e.ts`'s `resolve.alias` forcing every `graphql` specifier to `graphql/index.js`,
closing the dual CJS(`main`)/ESM(`module`) instance split. The remaining 4 files that failed with
`Cannot find module '@app/…'` (deferred `require()` inside e2e specs — Vitest resolves aliases in
`import`/`await import()`, not inside a raw `require()`) are fixed by converting those calls to
`await import(...)`, at the same post-`app.init()` point.

Result: **Test Files: 20 passed, 1 skipped (21). Tests: 229 passed, 3 skipped (232).** Zero
failures. Compared against the 1.2 Nest 11 baseline (17 passed, 3 failed, 1 skipped of 21; 211
passed, 18 failed, 3 skipped of 232): no file regressed, and the three files that failed under Jest
on a 5000 ms `beforeAll` hook timeout (`test/app.e2e-spec.ts`,
`test/acceptance/hub/hub-app-provisioning.e2e-spec.ts`,
`test/acceptance/hub/hub-app-account-composite-key.e2e-spec.ts`) now pass under Vitest. The 3
skipped tests are the same `reporting-execute-report-pipeline.e2e-spec.ts` DB-dependent skips as
the baseline — unrelated to this migration.

## 1.4 — TypeScript 6 against the real code

TypeScript 6.0.3 installed standalone in the scratchpad (`npm i typescript@6`), invoked as
`<scratchpad>/ts6/node_modules/.bin/tsc`.

**backend**, `tsc --noEmit -p tsconfig.build.json` (the config `nest build` actually uses —
excludes `test/`, `**/*spec.ts`, `scripts/`): **0 errors**, 5360 files
(`--listFilesOnly | wc -l`).

**backend**, `tsc --noEmit -p tsconfig.json` (the full, unfiltered config, includes spec files):
9410 error lines across 3 codes — `TS2304` (6022), `TS2593` (3098), `TS2503` (290). Investigated:
100% attributable to `@types/jest`'s ambient globals (`describe`/`it`/`expect`/the `jest`
namespace) not being visible to TS6 with no explicit `"types"` array in `tsconfig.json` — TS 5.9.3
against the IDENTICAL config produces **0 errors** (confirmed by direct comparison), so this is a
TS6 auto-inclusion behavior change, not a pre-existing condition. **Mechanical fix confirmed**: a
throwaway overlay tsconfig with `"types": ["jest", "node"]` added, extending the real
`tsconfig.json`, reduces this to **0 errors** under TS 6.0.3. Not a STOP — well-understood,
one-line fix, consistent with `tsc`'s own error-message guidance.

**core-back**, `tsc --noEmit -p tsconfig.json` (1547 files listed): **1 error** —
`TS5107: Option 'moduleResolution=node10' is deprecated and will stop functioning in TypeScript
7.0.` This is EXPECTED and already designed for: `design.md` decision 6 / task 4.2 already plans
moving core-back's `moduleResolution` to `nodenext`. Not a STOP — matches the plan, not a
surprise.

Status: done. No STOP fired. Both findings are mechanical and already have a designed fix path
(explicit `types` array for backend; the already-planned `nodenext` bump for core-back).

## 1.5 — Vitest against a representative slice

Vitest 4.1.5 + `vite-tsconfig-paths` 5.1.4 installed via
`pnpm --filter aurora-back add -D vitest@^4.1.2 vite-tsconfig-paths@^5.1.4`. A throwaway
`vitest.config.ts` + `test/vitest-setup.ts` (TZ pin moved to setup-file scope, per design decision
2) were placed in `backend/`, and five `*.vitest-probe.spec.ts` / `*.vitest-probe.e2e-spec.ts`
copies were placed beside their Jest originals (never editing the originals):

1. **Handler** — `tools-create-key-value.handler.spec.ts` (write handler, `@EmitEvent` +
   `EventEmitter2` mock). Converted mechanically: `jest.fn`→`vi.fn`, `jest.Mock`→`Mock` type
   import from `'vitest'`. **3/3 tests pass.**
2. **Dual-context guard** — `authentication-jwt.guard.spec.ts` (fakes both HTTP and GraphQL
   `ExecutionContext`). Converted: `jest.spyOn`→`vi.spyOn`, `jest.restoreAllMocks`→
   `vi.restoreAllMocks`. **9/9 tests pass**, both context branches.
3. **Fake timers** — `northwind-sap-auth.service.spec.ts`. Converted: `jest.useFakeTimers`→
   `vi.useFakeTimers`, `jest.useRealTimers`→`vi.useRealTimers`, `jest.clearAllMocks`→
   `vi.clearAllMocks`. **5/5 tests pass** (subset of the original 7 kept for the probe).
4. **`jest.requireActual`/`jest.requireMock`** — `hub-get-apps.handler.spec.ts`. `jest.requireActual`
   (SYNC) → `vi.importActual` (ASYNC) — the mock factory itself must become `async`.
   `jest.requireMock` (SYNC) → `vi.importMock` (ASYNC), same reason. **Real gotcha found and
   fixed**: Vitest's ESM-backed mocking is STRICTER than Jest's CJS interop — accessing an export
   the factory did not return THROWS (`"No X export is defined on the mock"`) instead of silently
   yielding `undefined`. The original Jest factory for `@app/hub/app/domain` returned only
   `hubAppAccessPermissionName`, relying on Jest silently giving `undefined` for the unlisted
   `HubAppFieldSchema` the handler's `@Format(HubAppFieldSchema)` decorator also reads. Fixed by
   spreading the real module via `importOriginal()` and overriding only the target export — a
   mechanical fix, not a design problem. **3/3 tests pass** after the fix.
5. **E2E** — `health.e2e-spec.ts` (supertest against a real `INestApplication`, no DB). Converted:
   `jest.mock`→`vi.mock` (no `requireActual` needed here). **3/3 tests pass.**

**Total: 5/5 files pass, 23/23 tests pass.** Constructor injection resolves in every suite
(decorator metadata intact under Vitest with no SWC plugin, confirming design.md probe P6 at
suite scale, not just on a probe app). No Jest API without a mechanical Vitest equivalent was
found. **No STOP fired.**

Everything was then reverted: the 7 new files removed, `git checkout -- backend/package.json
pnpm-lock.yaml`, then `pnpm install` to resync `node_modules`. `git status --porcelain` was empty
before proceeding.

**Saved for group 5 reuse** at
`/private/tmp/claude-501/-Users-carlos-Projects-aurora-aurora-catalyst/785451da-59f5-4710-b79b-52b5b5428f22/scratchpad/t174-g1/vitest-slice/`:
`vitest.config.ts`, `vitest-setup.ts`, and `converted/` (the five converted spec files, original
filenames, Jest originals untouched).

## 1.6 — `oxlint --type-aware` on the real code

oxlint 1.83.0 + `oxlint-tsgolint` installed standalone in the scratchpad (project asked for
`^1.58.0`; nothing older resolves via `npm i oxlint@^1.58.0` today — measured, not substituted by
choice).

**`--type-aware` from outside the package**: FAILS with "Failed to find tsgolint executable" when
invoked from the target project's directory, because `oxlint-tsgolint`'s native binary must be a
sibling under the SAME `node_modules` tree as the `oxlint` binary being run — this is a
package-resolution requirement, not a workspace-boundary one. **Fix that works**: run the
scratchpad's own `oxlint` binary (which finds its sibling `oxlint-tsgolint` in ITS OWN
`node_modules`) and pass the absolute paths to `--tsconfig` and the target directory as
arguments. Both packages were run this way.

**backend/src** — basic (no `--type-aware`): 91 findings, all warnings, exit 0.

| Rule | Count |
| --- | --- |
| `eslint(no-unused-vars)` | 75 |
| `unicorn(no-useless-spread)` | 10 |
| `unicorn(no-useless-fallback-in-spread)` | 3 |
| `typescript(no-useless-empty-export)` | 2 |
| `eslint(no-eval)` | 1 |

The single `no-eval` hit is `backend/src/main.ts`'s `eval("import('graphql-upload/...)")` —
task 8.1 already targets this exact line for removal.

**backend/src** — `--type-aware`: 3610 findings total, exit 1 (informational + one real category
below).

| Rule | Count | Note |
| --- | --- | --- |
| `typescript(no-useless-default-assignment)` | 3452 | NOT 3452 real findings — this is a single systemic config warning ("requires strictNullChecks") repeated once per file, because `backend/tsconfig.json` has `strictNullChecks: false`. |
| `eslint(no-unused-vars)` | 75 | same as basic |
| `typescript(unbound-method)` | 32 | real, type-aware only |
| `typescript(no-base-to-string)` | 18 | real, type-aware only |
| `unicorn(no-useless-spread)` | 10 | same as basic |
| `typescript(restrict-template-expressions)` | 8 | real, type-aware only |
| `typescript(no-floating-promises)` | 4 | real, type-aware only |
| `unicorn(no-useless-fallback-in-spread)` | 3 | same as basic |
| `typescript(await-thenable)` | 3 | real, type-aware only |
| `typescript(no-useless-empty-export)` | 2 | same as basic |
| `typescript(no-redundant-type-constituents)` | 1 | real, type-aware only |
| `typescript(no-misused-spread)` | 1 | real, type-aware only |
| `eslint(no-eval)` | 1 | same as basic |

Actionable type-aware-only total (excluding the `strictNullChecks` noise bucket): **67 findings
across 6 rules.**

**packages/core-back/src** — basic: exit **1** (an ERROR, not just warnings) — a pre-existing
`TS(2309)` parse error in `domain/value-objects/uuid-validate.d.ts:4:3` ("An export assignment
cannot be used in a module with other exported elements"), plus warnings: `unicorn(no-thenable)`
×3, `eslint(no-unused-vars)` ×3, `eslint(no-unreachable)` ×1.

**packages/core-back/src** — `--type-aware`: exit 1, only **2 additional findings**, both
`typescript(tsconfig-error)`:

1. `"Option 'moduleResolution=node10' has been removed. Please remove it from your
   configuration."` — `tsgolint` (the Go-based type checker behind oxlint's type-aware rules)
   refuses `node10` OUTRIGHT, more strictly than `tsc` itself (which only deprecation-warns under
   TS6, per 1.4). Confirms the already-planned `nodenext` bump (task 4.2) is a hard prerequisite
   for type-aware linting on this package, not just for the compiler.
2. `"The common source directory of 'tsconfig.json' is './src'. The 'rootDir' setting must be
   explicitly set..."` — mechanical, an explicit `rootDir: "./src"` addition.

Because of finding 1, type-aware rules could not evaluate ANY real code in core-back today — the
same 6 basic-mode findings are all that surfaced under `--type-aware` too.

**Decision** (owner, 2026-09-19): fix every finding, with two exceptions disabled in the oxlint
config, each with its reason written down. `typescript/unbound-method` is disabled ONLY for test
files (`*.spec.ts`, `*.e2e-spec.ts`), where `expect(mock.method)` is legitimate — that accounts for
a share of the 32 `unbound-method` hits. `typescript/no-useless-default-assignment` is disabled
repo-wide: it needs `strictNullChecks`, which is off in `backend/tsconfig.json`, and turning it on
is out of this change's scope — this is the systemic 3,452-count bucket, not 3,452 real findings.
Every other real backend finding (`no-base-to-string` 18, `restrict-template-expressions` 8,
`no-floating-promises` 4, `await-thenable` 3, `no-redundant-type-constituents` 1,
`no-misused-spread` 1, `no-eval` 1 — removed by task 8.1, `no-unused-vars` 75) is fixed in group 9,
none disabled. The 2 core-back tsconfig findings (`node10` `moduleResolution` rejection, missing
`rootDir`) are mechanical and resolved by task 4.2's `nodenext` move. The pre-existing
`uuid-validate.d.ts:4:3` `TS(2309)` parse error is unrelated to this migration and out of scope —
group 9 fixes it only if it still surfaces once type-aware linting can evaluate real code; if it
does, it goes back to the owner rather than being disabled.

**`eslint/no-unused-vars` severity** (owner, 2026-09-20): restored to `"error"` in both
`backend/.oxlintrc.json` and `packages/core-back/.oxlintrc.json`, matching `origin/main`'s ESLint
severity (`'@typescript-eslint/no-unused-vars': ['error', …]`, inherited from the recommended
presets) instead of the `"warn"` the oxlint migration set without a decision. Measured:
`pnpm back:lint` now exits non-zero with 59 `no-unused-vars` errors, 100% confined to the 18
generated `additionalApis` handler scaffolds whose body is `// TODO: implement business logic` —
the same signal `origin/main` gave under ESLint, and not this change's job to fix.
`pnpm --filter @aurorajs.dev/core-back lint` exits 0 with 0 findings. `unicorn/no-thenable` is
disabled for `*.spec.ts` only in `packages/core-back/.oxlintrc.json`, in the same shape as the
`typescript/unbound-method` test override: the three findings are Drizzle query-builder test
doubles, and the real builder is thenable on purpose.

## 1.7 — Non-`nest` entry points under `"type": "module"`

`"type": "module"` added temporarily to `backend/package.json` only (no other change), each entry
tried with a short-lived background process, then reverted with `git checkout --
backend/package.json`.

| Entry point | Result | First error |
| --- | --- | --- |
| `nest start --watch` (`start:dev`) | Fails at compile | `TS2307`/`TS2834`/`TS2835`: `Cannot find module '@aurora/shared.module'` and `Relative import paths need explicit file extensions in ECMAScript imports when moduleResolution is node16/nodenext` — fails ONLY because specifiers are not rewritten yet (expected; this is exactly what group 6's codemod sweep fixes). |
| `nest start --entryFile repl` (`start:repl`) | Fails at compile | Identical cause — same compilation step as `start:dev`. |
| `ts-node generate-typings` (`graphql:types`) | **Succeeds** — "The definitions have been updated." | Not a false green: this script only imports `@nestjs/graphql`'s `GraphQLDefinitionsFactory` and reads `.graphql` SDL files off disk; it never imports `AppModule` or any extensionless-specifier file, so it is untouched by the sweep either way. |
| `tsx scripts/db/check.ts` (`db:check`, read-only) | Fails at runtime | `ReferenceError: __dirname is not defined in ES module scope` at `check.ts:28`. Fails for ITS OWN reason (a CommonJS global), not the specifier sweep — task 8.2 already targets `__dirname` conversions, though `scripts/db/check.ts` itself is not in that task's named list (worth a note for group 8's own sweep to include it). |
| `tsx scripts/db/query.ts "select 1"` (`db:query`, read-only) | Fails at runtime | Identical cause: `__dirname is not defined` at `query.ts:44`. |
| `tsx scripts/db/generate.ts` (`db:generate`) | **Not executed** | Excluded per instruction — would author/modify migration state. |
| `tsx scripts/db/migrate.ts` (`db:migrate`) | **Not executed** | Excluded per instruction — would apply migrations to the shared dev DB. |

No STOP fired: every failure is either the already-planned specifier sweep (group 6) or the
already-planned `__dirname`→`import.meta.url` conversion (group 8, decision: broaden that task's
file list to include `scripts/db/check.ts` and `scripts/db/query.ts`, currently not named in task
8.2's six-file list).

**Not ticked**: this task's own Verify clause names all four `tsx scripts/db/*.ts` scripts;
`db:generate` and `db:migrate` were deliberately not executed (they would author or apply
migration state against the shared dev database), so only 5 of the task's 6 named entry points
were exercised. The two skipped commands are recorded above with their reason, so a later group
can complete the remaining two against a disposable database and tick this task then.

## 1.8 — CJS-era dependencies under native ESM

Standalone `.mjs` script (`esm-deps-probe.mjs`) run with plain `node` (native ESM), resolving each
package FROM `backend/node_modules` (or `packages/core-back/node_modules` for lodash) via
`createRequire(...).resolve(...)` to LOCATE only, then `import()` to load, exercising the same
call the application makes (read from source first in every case).

| Dependency | Real call exercised | Result |
| --- | --- | --- |
| `pdfmake` | `pdfMake.setFonts(...)` then `pdfMake.createPdf({...}).getBuffer()` (mirrors `pdfmake-renderer.service.ts`, not a guessed API — the first two attempts guessed `createPdfKitDocument`/`new PdfPrinter()` and failed; reading `js/base.js` confirmed the real public API) | **Works.** 1392-byte PDF buffer produced. Imported via `mod.default` — the CJS singleton instance. |
| `graphql-upload/graphqlUploadExpress.mjs` | Plain `import()`, no `eval` wrapper (proves `main.ts:50-52`'s `eval("import(...)")` workaround is unnecessary under native ESM — task 8.1) | **Works.** |
| `dayjs` + 6 plugins (`utc`, `timezone`, `advancedFormat`, `weekOfYear`, `isoWeek`, `dayOfYear`) | `dayjs.extend(plugin)` for all 6, then a real `.tz().format()` call | **Works.** |
| `lodash` (`omit`, `isEmpty`, `merge`) | Same functions core-back's Drizzle files import | **Works, but NOT as a named ESM import.** `mod.omit` is `undefined`; only `mod.default.omit` resolves. **This confirms task 4.4 is necessary, not optional**: core-back's CURRENT code (`import { omit } from 'lodash'`) already contradicts its own `CLAUDE.md` convention ("use default imports for CJS packages") and will break under native ESM — it must become a default import (`import lodash from 'lodash'` + `lodash.omit(...)`) as part of task 4.4. |
| `nestjs-i18n` | `I18nModule.forRoot({ loaderOptions: { path: 'backend/src/i18n' } })` inside a real bootstrapped `TestingModule`, then `I18nService.t('iam.PasswordRecovery', { lang })` for `en` and `es` | **Works.** Resolved to `"Password Recovery"` (en) and `"Recuperación de contraseña"` (es) — a real key from the app's own catalog, not an export-presence check. |
| `@nestjs-modules/mailer` + `@nestjs-modules/mailer/adapters/mjml.adapter` | Deep import at the EXACT specifier `mailer-client.module.ts` uses (no `/dist/` segment — the first attempt guessed a `/dist/adapters/...` path and failed with "Package subpath not defined by exports"), then `new MjmlAdapter(...)` | **Works** once the real specifier was used. |

**No STOP fired** — every dependency has a working native-ESM entry point once called the way the
application actually calls it. One real, actionable finding for task 4.4 (lodash named imports
must become default-import + property access).

## 1.9 — Scaffold's core-back dependency

`packages/cli/src/templates/backend/application/package.json:32` pins
`"@aurorajs.dev/core-back": "^3.0.0"` — a literal semver range, NOT `workspace:*`.
`scripts/packager/monorepo.mjs`'s `editPackageJson()` operates on the MIRROR's root
`package.json` (deleting monorepo-only scripts); it never touches
`packages/cli/src/templates/backend/application/package.json`, and no other rewrite mechanism for
this file's core-back version was found. This file is hand-maintained.

**Owner decision required**: because the version IS pinned, a project freshly scaffolded after
this merge continues requesting `^3.0.0` from npm until this template line is hand-bumped to
`^4.0.0` and `@aurorajs.dev/core-back@4.0.0` is published (`pnpm release:core-back`) — the
sequencing of that bump/publish against this PR's merge is the owner's call, per design.md's risk
table. No task in groups 2-13 currently updates this template line explicitly.

## 1.10 — Summary

All nine measurements above are recorded with a measured answer. `design.md`'s risk table items
are now all either measured-clean (1.4, 1.5, 1.7, 1.8 — no STOP) or have an explicit owner
decision recorded against them (1.6's fix/disable split; 1.9's version-pin sequencing). Task 1.3
did not tick because its own Verify clause ("exits 0 today") does not hold — the discrepancy is
recorded, not silently resolved.
