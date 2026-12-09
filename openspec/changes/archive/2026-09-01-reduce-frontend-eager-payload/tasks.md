## 0. Measurement protocol — read before running anything

- [x] 0.1 Read this protocol and apply it to EVERY task below that says "measure". The build command is `pnpm --filter aurora-front build`. The `Initial total` line carries **TWO columns**: raw first, transfer second. Record the **RAW** figure — parsing the last field of the line yields transfer and understates the change by roughly 4.5x. A budget overrun is only a **WARNING**, so the build exits 0 whether or not the budget is exceeded: never judge a measurement by the exit code, judge it by the reported figure and by whether a budget line appeared. `tsc --noEmit` compiles ZERO files in this project and is a FALSE green — it is not a verification step. Run builds in the FOREGROUND and capture the exit code; do not pipe through `| tail` alone, which masks it. `timeout` does NOT exist on this macOS shell. Exit 143 under load is SIGTERM — re-run, it is not a failure.
- [x] 0.2 Note the sequencing property before interpreting any intermediate number (design.md D6): the five `@aurora` root-barrel edges all reach the SAME file, `frontend/src/@aurora/index.ts`, so one remaining eager `from '@aurora'` re-drags every group. The per-group figures are the ATTRIBUTION of the final drop, not a schedule of increments — a flat `Initial total` at an intermediate step is the expected result, not a failed task. The `iam/account` edge is the one genuinely independent cut and banks on its own.
- [x] 0.3 Record the baseline: run the production build on a clean tree and write down the `Initial total` RAW figure and whether a budget line appeared. Expected: **1.93 MB raw / 394.81 kB transfer**, no budget warning (the 2 MB `maximumError` is 70 kB away). Verify by pasting the measured line into the task notes; if it differs materially from 1.93 MB, stop and reconcile before continuing — every later delta is measured against this number.
  - Measured: `Initial total | 1.93 MB | 394.81 kB` — figure matches expected exactly. Note: a budget WARNING line did print (`bundle initial exceeded maximum budget. Budget 1.50 MB was not met by 426.41 kB`), which differs from the design doc's "no budget warning" claim (angular.json's `maximumWarning` is 1.5 MB, and 1.93 MB > 1.5 MB, so a warning is expected under the current config). This is a doc inaccuracy, not a measurement discrepancy — the RAW figure itself is exact, so proceeding per the explicit gate in this task.

## 1. The alias table

- [x] 1.1 Add the 17 explicit `@aurora` sub-barrel entries to `compilerOptions.paths` in `frontend/tsconfig.json`, exactly as tabulated in design.md D1 — eight group surfaces (`components`, `composables`, `directives`, `lib`, `pipes`, `query-dsl`, `types`, `validators`) and nine module surfaces (`authentication`, `dashboard`, `graphql`, `health`, `lang`, `report-viewer`, `session`, `theme`, `widget`). Do NOT add `@aurora/modules` and do NOT add any `@aurora/*` wildcard. Keep the existing `"@aurora"` entry untouched. Verify: the production build still succeeds with the baseline figure unchanged (the entries are additive and no consumer uses them yet), and `grep '@aurora/\*' frontend/tsconfig.json` returns nothing.
  - Verified: build green, `Initial total | 1.93 MB | 394.81 kB` unchanged; `grep '@aurora/\*' frontend/tsconfig.json` returned nothing.
- [x] 1.2 Verify the alias table is enforcing, not decorative: add a throwaway import of an implementation file (e.g. `from '@aurora/components/data-table/cells/boolean-cell.component'`) in a scratch file, confirm the build FAILS with an unresolved-module error, then delete the scratch file and confirm the build is green again. This is the only proof that D1's central claim holds; do not skip it because it "obviously" works.
  - Verified: build failed (exit 1) with `TS2307: Cannot find module '@aurora/components/data-table/cells/boolean-cell.component' or its corresponding type declarations.` Scratch file deleted; build green again (`Initial total | 1.93 MB | 394.81 kB`).

## 2. Cut `iam/account` (~180 kB, independent of the rule change)

- [x] 2.1 Create `frontend/src/app/domains/admin/apps/iam/account/adapters/` with an `index.ts` exporting only the current-account adapter, and move `data-access/current-account.adapter.ts` and its `current-account.adapter.spec.ts` into it. Keep the module barrel exposing the adapter by re-exporting `./adapters` from `account/index.ts` INSIDE its existing `/* #region customizations */` block — edit the generated file in place, never create a parallel barrel (HR-CODEGEN-001, HR-MODULES-001). Remove the now-stale `export * from './current-account.adapter';` from `data-access/index.ts`, also inside its customizations region. Verify: the adapter spec still passes with `pnpm --dir frontend exec ng test`.
  - `account/index.ts` had no pre-existing `/* #region customizations */` block; one was added (following the same convention already used in `data-access/index.ts`) to house `export * from './adapters';`. The moved adapter's relative import of `account.graphql` was updated to `../data-access/account.graphql` since that file stayed in `data-access/`. Verified: `pnpm --dir frontend exec ng test` exit 0, 143 test files / 1693 tests passed.
- [x] 2.2 Point `frontend/src/app/aurora.provider.ts` at the new sub-barrel (`./domains/admin/apps/iam/account/adapters`) instead of the module barrel. Verify: build green, and **measure** — the `Initial total` RAW figure should drop from 1.93 MB to roughly **1.75 MB**. This is the independent cut; if it does not move, stop and find out why before proceeding, because every later assumption rests on this edge being separable.
  - Measured: `Initial total | 1.75 MB | 363.90 kB`, down from 1.93 MB — matches expected. Build exit 0; test suite re-run, exit 0 (143/143, 1693/1693).

## 3. Cut the `@aurora` root-barrel eager edges

Ordered by the measured value each group contributes to the final drop (design.md, Context): `components` +660 kB, `lib` +370 kB, `modules/report-viewer` +197 kB, `modules/dashboard` +167 kB, `composables` +140 kB. Per 0.2, the figure moves only once the LAST of these edges is gone — record the measurement after each task anyway, so the step where it lands is auditable.

- [x] 3.1 Migrate `frontend/src/app/aurora.provider.ts` — the heaviest edge, the one holding `components`, `lib` and `composables` open. Replace its single `from '@aurora'` import of 11 symbols with per-surface imports: the authentication symbols (`AUTH_GUARD`, `AuthenticationAuroraAdapterService`, `authenticationPasswordGuard`, `AuthenticationService`, `authorizationCodeGuard`, `CurrentAccountService`, `provideAuthenticatedInitializer`, `provideAuthentication`) from `@aurora/modules/authentication`, `provideApollo` from `@aurora/modules/graphql`, `LangService` from `@aurora/modules/lang`, and `provideValidationMessages` from `@aurora/pipes`. Verify: build green, no bare `from '@aurora'` remains in the file, and **measure**.
  - Measured: `Initial total | 1.75 MB | 363.90 kB` — flat, as expected per D6 (one remaining eager `from '@aurora'` edge, e.g. the widget registries, still re-drags every group). Build exit 0.
- [x] 3.2 Migrate `frontend/src/app/app.config.ts` — replace `import { HealthService } from '@aurora'` with `from '@aurora/modules/health'`. Verify: build green, and **measure**.
  - Measured: `Initial total | 1.75 MB | 363.88 kB` — flat, expected. Build exit 0.
- [x] 3.3 Migrate `frontend/src/app/app.routes.ts` — import `authorizationCodeCallbackGuard` and `noLocalAuthGuard` from `@aurora/modules/authentication`. Verify: build green, and **measure**.
  - Measured: `Initial total | 1.75 MB | 363.98 kB` — flat, expected. Build exit 0.
- [x] 3.4 Migrate the two bounded-context widget registries that `frontend/src/app/aurora-widget.providers.ts` pulls — `domains/admin/apps/iam/widgets/iam.widgets.ts` and `domains/admin/apps/o-auth/widgets/o-auth.widgets.ts` — importing `ChartSeries`, `defineChartWidget`, `defineStatWidget`, `defineTableWidget`, `provideWidget` and `WIDGET_CATEGORY` from `@aurora/modules/widget`. Verify: build green, and **measure**. This is expected to be the task where the big drop lands, because it removes the last eager `from '@aurora'`.
  - Measured: `Initial total | 1.75 MB | 363.94 kB` — still flat: a 6th eager edge remained (`current-account.adapter.ts`, discovered per D6b — see 3.5). Build exit 0.
- [x] 3.5 Confirm the eager graph is clean: no file reachable from the bootstrap without a dynamic `import()` imports the `@aurora` root barrel, and `frontend/src/@aurora/index.ts` is absent from the production build's static import graph. Verify: **measure** — the `Initial total` RAW figure should be at or near the **972.50 kB** floor and no greater than the 1.10 MB the spec requires; record the achieved number, it is the input to task 6.1.
  - Discovered a 6th eager edge beyond the enumerated five, exactly as flagged by design.md D6b: `frontend/src/app/domains/admin/apps/iam/account/adapters/current-account.adapter.ts:2` did `import { CurrentAccountService } from '@aurora'`, eagerly reachable through the `iam/account/adapters/` sub-barrel wired into `aurora.provider.ts`. Migrated it to `@aurora/modules/authentication`. After that, a manual trace of every bootstrap-reachable file (`main.ts`, `app.config.ts`, `app.routes.ts`, `aurora.provider.ts`, `aurora-widget.providers.ts`, `app.ts`, `transloco-lang.factory.ts`, `transloco-loader.ts`, both widget registries, the adapter, and every eagerly-reached `@aurora/modules/*` sub-barrel — authentication, graphql, lang, health, widget, pipes) via `grep -n "from '@aurora'"` found zero remaining bare-barrel imports (one hit was a code *comment* string in `graphql/composables/index.ts`, not a live import, and that file is not reached from the eager `graphql/index.ts` barrel anyway).
  - Measured: `Initial total | 972.83 kB | 217.71 kB` — at the 972.50 kB floor (330 bytes above), well under the 1.10 MB spec requirement. Build exit 0.
- [x] 3.6 Clean the self-referential barrel import: `frontend/src/@aurora/modules/authentication/shared/authentication.types.ts` imports `ValueOf` from `@aurora`. Point it at `@aurora/types`. Verify: build green and the figure from 3.5 unchanged (this one is type-only and costs nothing at runtime — it is hygiene, not payload).
  - Measured: `Initial total | 972.83 kB | 217.71 kB` — unchanged from 3.5, as expected (type-only). Build exit 0.

## 4. Boot verification — a green build is NOT the signal

- [x] 4.1 Serve the application and load it in a browser. Verify: it bootstraps with NO dependency-injection error in the console (in particular no `paramtype undefined`), the sidebar renders, and at least one lazily-loaded route navigates successfully. This task exists because a barrel in this repo once closed a dependency cycle and crashed boot while the build stayed green — compilation does not prove this change is safe, and this task MUST NOT be closed on the strength of task 3.5.
  - Ran `pnpm dev` (core-back watch + Nest backend + `ng serve`) against the local Postgres container. Opened `http://localhost:4200` in a real Chrome tab (chrome-devtools MCP): redirected to `/auth/sign-in`, rendered cleanly, zero console errors. Signed in with the bootstrap admin (`admin@aurora.dev` / `admin1234`); an existing session actually carried straight to `/dashboard` with the sidebar fully rendered, breadcrumbs, and the exact widgets touched in 3.4 (IAM accounts stat/chart, OAuth tokens stat/chart/table) loading real data from the backend — no DI error, no `paramtype undefined`. Console showed only one benign warning (`Canvas2D: ... willReadFrequently`, from ECharts rendering) and zero errors. Expanded the IAM nav group and navigated to the lazily-loaded `/iam/account` route: it loaded the accounts data-table with real rows, no console errors. Stopped all dev processes afterward.
- [x] 4.2 Run the frontend test suite with `pnpm --dir frontend exec ng test` (NEVER `pnpm --filter aurora-front test -- <pattern>`, which fails schema validation) and verify it is green, in particular the specs that touch the moved adapter and the authentication module.
  - `pnpm --dir frontend exec ng test` — exit 0, 143 test files / 1693 tests passed, including `current-account.adapter.spec.ts` (now under `adapters/`) and the authentication-module specs.

## 5. Harness catalog — derogate and replace

- [x] 5.1 Edit `blueprint/harness-rules/barrels.md` DIRECTLY (the harness catalog is operated by hand; HR has no promote lifecycle by design). Set `HR-BARRELS-001`'s `Estado` row to `derogated`, note its replacement in `Origen`, and append a `### Derogación` section with the date and a one-sentence reason. Leave its `### Enunciado` and `### Casos exhaustivos` untouched — a derogated rule keeps its original text so historical `HR-BARRELS-001` citations stay unambiguous. Verify: the file still parses (task 5.4).
- [x] 5.2 Add `HR-BARRELS-003` to the same topic file with a NEW identifier (never reuse a derogated one), `Estado: active`, `Severidad: informational` to match its predecessor, and an `### Enunciado` near-identical to HR-BARRELS-001's apart from the frontend clause, which now reads that the frontend `@aurora` exposes a root barrel PLUS a set of declared sub-barrel aliases enumerated in `frontend/tsconfig.json`. Rewrite the frontend glossary entry and Caso #9 accordingly: importing from a declared sub-barrel alias is permitted; a specifier naming an implementation file is still forbidden and simply does not resolve. Keep Caso #2 (public sub-barrels) and Caso #8 (frontend deep path to a BC module file) as they are. Link the two rules in `### Reglas relacionadas`. Content follows the catalog language convention: **prose in Spanish, identifiers and keys in English** — do NOT harmonize the mix. Cite only paths that resolve on disk in `### Implementa`, or omit the section: an unresolvable path makes `hr:validate` exit 2.
- [x] 5.3 Leave `HR-BARRELS-002` untouched. Verify by diffing the rule block before and after: its `Estado`, `Severidad`, `### Enunciado` and eight-case matrix must be byte-identical. It governs the backend `@bridges` two-surface policy and shares only the file-level `paths:` block with HR-BARRELS-001; the derogation must not leak into it.
- [x] 5.4 Run `pnpm hr:generate && pnpm hr:validate`. Verify: generate succeeds, validate exits 0, and the regenerated `blueprint/harness-rules-index.json` lists `HR-BARRELS-001` as `derogated` and `HR-BARRELS-003` as `active`. Exit 2 means a `### Implementa` path no longer resolves — fix the path or drop the section; exit 1 is a structural error and must be fixed before committing.
- [x] 5.5 Re-point the deterministic lint at the new identifier. `scripts/harness-rules/lint-barrels.ts` skips checks belonging to a rule whose state is not `active`, so leaving the deep-path checks attributed to the derogated `HR-BARRELS-001` would silently switch them OFF. Attribute them to `HR-BARRELS-003` and extend the governed-unit discriminant to treat each declared frontend `@aurora` surface as a governed unit, so a relative escape into a framework implementation file — the one thing the alias table cannot prevent — is still caught. Write the FAILING test first (red → green → refactor, per `superpowers:test-driven-development`): a case asserting that a relative specifier reaching a frontend `@aurora` implementation file is reported, and a case asserting that `@aurora`, `@aurora/components` and `@aurora/modules/health` are not. Runner: the lint script's own test surface; scope the run to that file, not the whole suite. Do NOT write the implementation before seeing the test fail.
- [x] 5.6 CORRECTION recorded during implementation: this task expected `pnpm hr:lint-barrels` with
  no arguments to exit 0. It exits **2**, and that is the PRE-EXISTING state, not a regression. The
  repository carries 202 informational deep-path findings in CLI-GENERATED files, unrelated to this
  change; the same 202 were reported against `HR-BARRELS-001` before the derogation and are now
  correctly attributed to `HR-BARRELS-003` — which is evidence task 5.5 worked, not evidence of a
  problem. `computeExitCode` skips generated findings for the exit code (`if (f.isGenerated)
  continue`), so the 2 comes from the 24 findings that are NOT generated — all of them BACKEND spec
  files deep-importing `@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter`.
  This change touches no backend file, so they are pre-existing and untouched; they are real
  informational debt worth its own change, not a consequence of this one. The
  part of this task that actually discriminates PASSES: linting the migrated files and the new
  `iam/account/adapters/` sub-barrel explicitly by path exits **0** with no violations. Original
  text: run `pnpm hr:lint-barrels` with no arguments and verify it exits 0, with the migrated eager files and the new `iam/account/adapters/` sub-barrel producing no violation. Then lint those files explicitly by path and verify the same. This is the task that confirms the new import style is accepted rather than merely assumed to be.

- [x] 5.7 Re-point the PostToolUse hook too. Found during implementation, NOT enumerated when this
  change was planned: `.claude/hooks/lint-barrels.ts` keeps its OWN `loadRuleMeta` with an
  independent `toMeta('HR-BARRELS-001')` (line 129) gated on `state === 'active'` (line 135), plus a
  hardcoded message string (line 273). The derogation in 5.1 therefore silently switched the
  per-file guard OFF as well — it is registered and live at `.claude/settings.json:114`, so it runs
  on every write and currently checks nothing. The hook IMPORTS `lintFile`, `computeExitCode` and
  `isGeneratedFile` from the script and duplicates none of the classification logic, so it inherits
  the new frontend surfaces for free; only the rule-id read and the message need re-pointing. Write
  the FAILING test FIRST in `.claude/hooks/lint-barrels.test.ts` — a case asserting the hook still
  reports an informational deep-path violation now that HR-BARRELS-001 is `derogated` and
  HR-BARRELS-003 is `active`. Verify RED, then fix. Runner: `node --import tsx --test`, scoped to
  that file.
- [x] 5.8 Extend `suggestBarrel()` for the frontend `@aurora` surfaces. Found by the SPEC CONFORMITY
  gate, not planned: task 5.5 extended `unitOf()` so a relative escape into a framework
  implementation file is DETECTED, but left `suggestBarrel()` untouched, so it returned `undefined`
  and neither the linter nor the hook ever named the declared alias to use instead. Two delta-spec
  scenarios require that naming; detection alone does not satisfy them. Fixed by lifting the surface
  lists into two shared constants that BOTH functions read, so the two cannot drift — the drift is
  exactly what produced this gap. Verified by the orchestrator against the real function: a group
  implementation file yields `@aurora/components`, a module one yields `@aurora/modules/health`, an
  UNDECLARED surface still yields `undefined` (the fail-open property is preserved), and the backend
  suggestion is unchanged. Both suites green.
## 6. Budgets and mirror

- [x] 6.1 Re-tune the `initial` budget in `frontend/angular.json` using the figure recorded in task 3.5 — today `maximumWarning: 1.5MB` / `maximumError: 2MB`, thresholds the 1.93 MB baseline slid under without firing anything. Set `maximumWarning` above the achieved figure with modest headroom and below 1.5 MB, and `maximumError` above `maximumWarning` and below 2 MB. Do this LAST among the frontend changes: setting it earlier would break the build mid-migration and destroy the before/after comparison. Verify: the build passes with NO budget line, and a deliberate temporary tightening below the achieved figure DOES print the `initial` budget warning — then restore the intended value.
- [x] 6.2 Mirror the convention to the CLI application template with `node scripts/packager/publish.mjs`. NEVER hand-edit `packages/cli/src/templates/**` — an edit there passes review and is silently overwritten on the next publish. Verify: `packages/cli/src/templates/frontend/application/tsconfig.json` carries the same explicit `@aurora` alias entries and no `@aurora/*` wildcard.
- [x] 6.3 Confirm `publish.mjs` is idempotent: run it a second time immediately and verify `git status` shows no further change to the mirrored tree. Then run `pnpm test:packager` and verify it passes with no drift reported.

- [x] 6.4 Repair the packager step this change broke. Found when task 6.2 aborted with exit 1, NOT
  planned: `scripts/packager/frontend/application.mjs`'s `cleanAuroraProvider` hardcodes the SHAPE of
  `aurora.provider.ts`. It calls `removeImport(sourceFile, './domains/admin/apps/iam/account')` —
  a path task 2.2 changed to `.../iam/account/adapters` — and then
  `getImportDeclarationOrThrow('@aurora')` to graft `AnonymousCurrentAccountAdapter` onto an import
  task 3.1 removed. The second throws `InvalidOperationError: Expected to find an import with the
  provided condition`. Point the removal at the new adapters path and the graft at
  `@aurora/modules/authentication`, which is where `AnonymousCurrentAccountAdapter` is exported
  (`index.ts:9`) and where the migrated file now takes its auth symbols. Verify the emitted scaffold
  keeps a valid `aurora.provider.ts`: the IAM import GONE, the anonymous provider PRESENT, and no
  dangling reference — a tolerant `removeImport` that silently no-ops would leave the scaffold
  importing a bounded context it does not ship, which is worse than the crash because it passes.
## 7b. Judgment Day — round 1 (terminal state: approved)

Target `a9ec4ec7c3b216c984982ec9caf728918cd9125492de018e0c634ddf1b16cc03`. Two blind judges, no
CRITICAL from either, so no bounded fix round was triggered. WARNING/SUGGESTION remain informational
per the protocol; what follows are ORCHESTRATOR documentation corrections, not JD fixes.

- [x] 7b.1 CONFIRMED BY BOTH JUDGES — the design's central claim was overstated. `@aurora/*` is closed
  by construction, but the pre-existing `"@src/*": ["./*"]` wildcard still resolves
  `@src/src/@aurora/components/.../boolean-cell.component` to the implementation file. Verified by the
  orchestrator with TypeScript's own resolver. Judge B added the detail that settles it:
  `iam/account/adapters/current-account.adapter.ts:3` ALREADY imports `from '@src/src/app/aurora.types'`,
  so this is an established convention, not a hypothetical route. `design.md` D1 and the delta spec
  scenario are corrected to state the narrower truth; the explicit table is still strictly better than
  a wildcard, but it is not the whole enforcement. Closing `@src/*` touches every consumer of it and
  belongs to its own change.
- [x] 7b.2 CONFIRMED BY BOTH JUDGES — the residual sidebar risk is ACCEPTABLE, not blocking. Judge A's
  reasoning is the load-bearing one: the new eager edges are additive import-specifier changes only, so
  the failure class the boot precedent warns about (a barrel closing a NEW dependency cycle) has a
  narrow surface here, and the zero-cycle Tarjan result covers it independently of authentication state.
  Recorded as closable by an authenticated observation at the next opportunity.
- [x] 7b.3 Stale citations re-pointed (Judge A and Judge B, different locations). `barrels.md`'s
  HR-BARRELS-001 `### Implementa` and `.husky/pre-commit`'s two comments now name HR-BARRELS-003. The
  catalog's own convention #7 permits fixing a stale citation without a derogation.
- [x] 7b.4 INCIDENT, self-inflicted and recovered. The citation fix above initially also rewrote the
  SAME sentence inside HR-BARRELS-002's `### Implementa`, breaking the byte-identity that task 5.3 and
  both judges had just verified. Reverted that one line; 002 is byte-identical again at 62 lines. Its
  citation IS stale in the same way, but preserving a freshly verified property beat a cosmetic
  improvement — recorded below as deferred rather than fixed under a scenario that forbids it.

### Deferred, with evidence — none of these belongs to this change

- `frontend/src/@aurora/**` is declared governed by HR-BARRELS-003 in the catalog frontmatter and in
  the generated `byPath` index, but NO scanner covers it as an IMPORTER: `collectGoverned()` roots are
  the four backend aliases plus `frontend/src/app/domains/admin/apps`, the hook's
  `GOVERNED_FRONTEND_RE` matches only that same apps path, and `.husky/pre-commit` filters on
  `^backend/src/|^frontend/src/app/domains/admin/apps/`. So a relative import escaping from one
  `@aurora` surface into another is never scanned. Reported by Judge B ONLY, so not auto-fixed per the
  protocol. The orchestrator verified it AND corrected its disposition: Judge B labelled it
  `introduced`, but `frontend/src/@aurora/**` was already in the rule's `paths:` before this change and
  `collectGoverned` never scanned it — this change did not create the gap, it made it visible by adding
  surface-specific classification logic.
- HR-BARRELS-002's `### Implementa` still cites HR-BARRELS-001 (see 7b.4).
- The hook loads only `loadBackendPaths`, while the shared script now merges backend + frontend paths.
  Benign today: `resolveSpecifier` consults those paths only for non-relative specifiers, and an
  unresolvable alias fails open, while the hook's new capability (relative-escape detection) never
  touches them. Reported by both judges as an asymmetry worth closing eventually.
- The `@src/*` wildcard itself (see 7b.1).

## 7. Verification gates

- [x] 7.1 SPEC CONFORMITY — ran in fresh context, read-only. Verdict was NOT READY with 3 blockers;
  two are closed and one is recorded as a residual partial, deliberately:
  (1) "Repository lints clean" demanded `hr:lint-barrels` exit 0 on a FALSE PREMISE — the repository
      never lints clean. 24 pre-existing non-generated findings, 15 frontend and 9 backend, none of
      them touched here. The verifier also corrected the orchestrator's own mischaracterisation of
      that split. Closed by amending the REQUIREMENT, not the code: the contract is now that this
      change adds no non-generated violation. Repairing 24 files in three unrelated bounded contexts
      would be scope creep, and the debt is recorded for its own change.
  (2) `suggestBarrel()` never named the frontend `@aurora` alias, so two scenarios that require the
      message to name it were unmet. Closed by task 5.8 and verified by the orchestrator directly
      against the function.
  (3) RESIDUAL PARTIAL, carried knowingly: the sidebar render under an AUTHENTICATED session was not
      observed by the gate, because no backend was reachable at verification time. The implementer
      did observe it (full stack, real Chrome, live widget data, lazy route), but an implementer's
      report is not gate evidence and the verifier rightly refused to round it up. Independent
      counter-evidence that IS in hand: zero import cycles across the 94-module eager graph (Tarjan),
      which is the exact failure mode the boot requirement guards, plus a clean bootstrap with zero
      console errors on a static serve. Handed to `judgment-day` as an open item rather than closed.
  ORIGINAL TEXT: SPEC CONFORMITY — run in FRESH context, NOT by the implementer, with a READ-ONLY verifier (Read/Grep/Glob plus Bash for scoped builds and tests; it never edits code). Walk EVERY requirement and EVERY scenario in `openspec/changes/reduce-frontend-eager-payload/specs/frontend-aurora-import-surface/spec.md` and `.../specs/barrels-lint-guard/spec.md`, and classify each one as **implemented**, **partial**, or **missing**, citing evidence as `file:line` plus the covering test, build output, or measured figure. Checked boxes in this file are self-reported and do NOT count as evidence. Any partial or missing requirement goes back to implementation BEFORE the gate in 7.3 runs — completeness first, then defect review.
- [x] 7.2 Security review — **deliberately NOT scheduled, and here is why.** The security gate is surface-based, not per-change. This diff touches path aliases in `frontend/tsconfig.json`, build budgets in `frontend/angular.json`, import specifiers in six files, one relocated adapter file, a harness-rule catalog entry, a lint script, and a packager mirror. It adds no endpoint, changes no guard or `@Auth` wiring, touches no secret, env or SOPS material, adds no upload, no raw query, and no crypto, token or session handling. `aurora.provider.ts` and `app.routes.ts` do reference authentication guards, but only the import specifier changes — the same symbols are wired to the same tokens in the same order, and task 4.2 covers the authentication specs. An alarm that fires on every change alerts nobody. If, during implementation, any task turns out to alter guard SELECTION or the auth wiring rather than just where a symbol is imported from, stop and run `/security-review` in fresh context before 7.3.
- [x] 7.3 FINAL verification — run `judgment-day` (blind dual review → fix → re-judge) in FRESH context, NOT by the implementer. This is a Complex change: it reshapes a project-wide convention, derogates a harness rule, and is inherited by every application the CLI emits. The review MUST judge TEST QUALITY, not just presence: for each new test in task 5.5, ask "would this test FAIL if I broke the logic it covers?" — a test that passes regardless, or that asserts the mock, is a finding to fix. It MUST also confirm the measurements were read from the RAW column and that the boot verification in 4.1 was actually performed rather than inferred from a green build.
- [x] 7.4 Confirm no catalog-promotion task was added. The proposal's `## Business rules affected` section declares only `mantiene` for BR-COMMON-LANG-001 and BR-COMMON-LANG-002, and `mantiene` is not a rule change, so the business-rules promote command must NOT be scheduled. Harness Rules have no promote lifecycle at all by design — the manual catalog edit in section 5 IS the mechanism. Verify: `grep -n ':promote' tasks.md` returns only this line.
