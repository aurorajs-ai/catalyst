## Context

See `proposal.md` — Why. The constraints that shape the approach, all measured:

- The version bump alone is safe. With versions bumped and the app still CommonJS, `core-back` (`tsc`) and `backend` (`nest build`) compile clean with zero source edits, and backend Jest with `--experimental-vm-modules` matches the Nest 11 baseline exactly (243/243 suites, 2150/2150 tests).
- The cost is concentrated in two mechanical sweeps: ~11,400 import specifiers across `backend/src` (3,785 relative + 7,187 aliased) and `packages/core-back/src` (429 relative), and ~490 template call sites in `packages/cli` that hand-build an import path.
- `backend/src` is 79% generated (2,715 of 3,452 files carry `@aurora-catalyst-generated`) and has 0 `.origin` files today, so the generator and the checked-in tree must agree on the specifier form or the next `catalyst generate` reintroduces the old one.
- NO CI job runs the backend's tests or build on a pull request. `deploy-unified.yml` runs them only on push to `environments/**`. Verification is local, and its evidence goes in the PR.
- `packages/core-back/` is a supervised-only path (`SUPERVISED_ONLY_PATHS`, `scripts/backlog/guards.ts`), so this change is never dispatched: a person drives it in an interactive session.
- `main` keeps receiving dispatched work while this branch is open, and the branch touches almost every file in `backend/src`.

## Goals / Non-Goals

**Goals:**

- Land on the official NestJS 12 ESM template's shape (`"type": "module"`, `nodenext`, `nest build`, Vitest, oxlint) with no workaround standing in for a template feature.
- Keep the tree green at every commit, so each commit is a reviewable work unit and a bisect lands on a real cause.
- Keep every harness constraint that governs `backend/` measurable after the change, not merely un-failing.
- Make the mechanical part of the diff auditable: a reviewer reads one script, not 11,400 edits.

**Non-Goals:**

- Adopting Vite as a build tool. Vite arrives only as Vitest's engine; `nest build` (tsc) stays.
- Touching `frontend/`, `packages/core-front/` or the CLI's own Mocha runner.
- Improving test coverage, refactoring handlers, or changing any runtime behaviour. A behavioural diff inside this change is a defect.
- Building a reusable codemod facility.

## Decisions

### 1. `nodenext` with explicit specifiers, not `moduleResolution: bundler`

`module: nodenext` + `moduleResolution: nodenext`, and every relative or aliased specifier gains `.js` (file) or `/index.js` (barrel directory).

The shortcut was measured and rejected. Probe P5: `module: esnext` + `moduleResolution: bundler` with extensionless specifiers COMPILES and then dies at boot with `ERR_UNSUPPORTED_DIR_IMPORT`. It moves the failure from the line that is wrong to the process that will not start — the opposite of what the project wants, and a textbook safety net over a visible problem (golden rule 2). Probe P3 shows the same asymmetry from the other side: under `nodenext`, an extensionless alias fails with TS2307 even though the Nest CLI's emit still rewrote it correctly and the app booted. Probe P4: the explicit form compiles with 0 errors and boots.

Rejected alternatives:

- **A custom Node loader or resolver hook.** Would make extensionless specifiers work at run time. Refused: with explicit specifiers `tsc` fails at the offending line; with a hook nothing ever fails and the wrong line survives forever.
- **Dropping the path aliases.** Not needed. The Nest template supports `paths`, and the repo has ZERO `baseUrl`, so TS 6's `baseUrl` deprecation (TS5101) costs nothing here. The five aliases stay; only the tail of each specifier changes.

### 2. Vitest, not Jest with `--experimental-vm-modules`

Probe P2: Jest 30.5.2 + ts-jest against `@nestjs/testing@12` with no flag fails `Must use import to load ES Module`; `jest-runtime` gates on `vm.SourceTextModule.prototype.hasAsyncGraph`, exposed only under the flag. The real-repo spike confirms the flag makes the backend suite pass — which is exactly what makes it a workaround rather than an option: the suite would pass only while a Node experimental flag is pinned into every invocation. `scripts/backlog/guards.ts:436` (`ALLOWED_TEST_SCRIPT`) accepts only a bare script name, so the flag would have to hide inside the script, where the person reading a failure does not see it.

`core-back` is not even reachable that way: it fails with AND without the flag, because its `tsconfig.json` (`module: commonjs`, `moduleResolution: node`) plus its inline ts-jest override force CommonJS and 40 suites die on `ReferenceError: exports is not defined`.

Probe P6: Vitest 4.1.11 / Vite 8.3.0 with the official template's config and no SWC plugin resolves constructor injection (decorator metadata is emitted) and `vi` works. That is the whole risk of the runner swap for a NestJS codebase, and it is measured.

Rejected alternatives:

- **Jest with the flag.** Above.
- **`node:test` + `tsx`**, the runner the harness scripts use. It has no module mocking; 81 backend/core-back files mock modules and 190 files use `jest.fn`. That is a rewrite of the suite, not a runner swap.

**Configuration shape.** `vitest.config.ts` and `vitest.config.e2e.ts` at the package root, `plugins: [tsconfigPaths()]`, `test: { globals: true }`. One thing is dropped and one moves:

- The `moduleNameMapper` doubles for `uuid`, `mime` and `mime/lite` existed only because ts-jest's CommonJS transform could not `require()` either pure-ESM package. Vitest loads real ESM natively, so the doubles are deleted rather than ported to Vitest's `alias`: `backend/test/mocks/` goes away with them.
- The `TZ=Europe/Madrid` pin currently in `backend/test/jest-global-setup.ts` moves into Vitest's own setup. It must NOT move into a test body: a `TZ` assignment inside an `it()` is inert (measured previously in this project).

**Two known Vitest traps, carried as constraints.** `vi.mock` leaks between files when `isolate: false` — isolation stays on. And a test that passes whether or not the logic exists is a defect: each converted file is checked by breaking the logic it covers and seeing the test go red.

### 3. Test strategy and runner

Two bodies of hand-written logic are written test-first (red → green → refactor), and nothing else in this change is:

| Subject | Runner | Command |
| --- | --- | --- |
| The codemod (`scripts/esm-specifiers/`) | `node --import tsx --test` | `pnpm test:esm-specifiers` |
| `importManager` and the backend `.eta` templates | Mocha + Chai | `pnpm cli:test` (after `pnpm --dir packages/cli install`) |
| `lint-barrels.ts` resolver, structural checks and mock extraction | `node --import tsx --test` | `pnpm test:catalog` |
| The migrated backend suite | Vitest | `pnpm --filter aurora-back test` |
| The migrated core-back suite | Vitest | `pnpm --filter @aurorajs.dev/core-back test` |

The 2,715 generated files in `backend/src` are exempt from TDD by the project's rule: a `.spec.ts` beside a file the next `catalyst generate` overwrites is not a test, it is a hostage. The generated shape is tested at the `.eta` level, through `pnpm cli:test`, which already asserts emitted import lines with string `.include` across 2,153 tests.

### 4. CLI 12 + TypeScript 6 land FIRST, while the app is still CommonJS

This is what makes the specifier sweep possible without a red tree, and it comes from two probes that differ in exactly one variable:

- Probe P7 — CommonJS, Nest 11, **CLI 11**, TS 5.9, explicit alias specifier: compiles, but the CLI does **not** rewrite the alias, and it fails at run time.
- Probe P8 — CommonJS, Nest 11 runtime, **CLI 12 + TS 6**, explicit alias specifier: compiles, rewrites, boots.

So `@nestjs/cli@12` + `typescript@6` are a prerequisite of the sweep, not a consequence of the runtime bump. `@nestjs/schematics@12` declares `peer typescript >=6.0.0`, so the pair moves together. With them in place, the explicit specifiers can land on a still-CommonJS app that builds, boots and tests green — and the flip to `"type": "module"` becomes a small, isolated commit instead of the same commit as an 11,400-line diff.

`packages/core-back` has 0 alias imports, so its 429 relative specifiers need no rewriter: under `module: commonjs` an `import … from './x.js'` emits `require("./x.js")`, which resolves against the `dist` it already produces.

### 5. oxlint replaces ESLint, and the boundary rules move with it

Probe P9: oxlint ^1.58 with `jsPlugins: ["eslint-plugin-boundaries"]` and the typescript `import/resolver`, under `"type": "module"` and TS 6, flags a cross-BC import both by alias and by relative path. That is HR-BRIDGES-002's enforcement, preserved. `packages/core-back`'s `no-restricted-imports` ban on `@app/*`, `@api/*`, `@bridges/*`, `@config/*` and `**/backend/src/**` moves the same way.

`backend/eslint.config.mjs` declares `sourceType: 'commonjs'` (line 22) — the file names the module system this change removes, so it is edited in any scenario. Keeping ESLint alongside would leave a second lint stack whose only justification is that it was there first.

**The deprecated rule syntax is updated in this change.** P9 measured the plugin warning that this project's configuration uses the retired spelling — `element-types` → `dependencies`, `rules` → `policies`, `mode: full` → `partialMatch: false`, tuple selectors, `${…}` → `{{…}}`. It still works. It is updated anyway because the warning is present on every lint run today: a permanent warning is noise that teaches the reader to skip warnings, and the alternative is to carry a deprecation into a config file that is being rewritten line by line regardless.

Rejected alternative: **keep ESLint, skip oxlint.** Costs nothing today and is the "existing code is context, not law" case — the shape would be kept only by inertia, against the change's stated goal of template parity.

**Disposition of 1.6's findings.** Every real finding is fixed. Two exceptions stay disabled, each with its reason in the oxlint config: `typescript/unbound-method`, off only for `*.spec.ts`/`*.e2e-spec.ts` (`expect(mock.method)` is a legitimate unbound reference in a test), and `typescript/no-useless-default-assignment`, off repo-wide (needs `strictNullChecks`, off in `tsconfig.json`, out of scope). `unicorn/no-thenable` is off only for `*.spec.ts` in `packages/core-back/.oxlintrc.json` — the three findings are Drizzle query-builder test doubles, and the real builder is thenable on purpose. `eslint/no-unused-vars` is `"error"` in both packages, matching the severity ESLint carried on `origin/main`: the 59 findings it now surfaces in `backend` are all inside the 18 generated `additionalApis` scaffolds awaiting an implementation, a true signal this change does not fix.

### 6. `core-back` goes ESM-only; the major bump is a release-time act, not a hand-edit

The package's format changes, which is breaking for any consumer, so it takes a major version — but the bump itself happens at release, not in this change. `pnpm release:core-back` (`scripts/release-helpers.ts`) always bumps from the CURRENT version through its `patch | minor | major | cancel` menu, then builds, tests, bumps, commits, tags and publishes. So this change does not hand-write `4.0.0`: `packages/core-back/package.json` keeps `version: 3.0.0` at merge time, and a person runs `pnpm release:core-back`, picking `major`, after the merge — that run produces `4.0.0`.

The CLI is released AFTER core-back: the scaffold (`packages/cli/src/templates/backend/application/package.json:32`) pins `@aurorajs.dev/core-back` by a literal semver range, not `workspace:*`, so a scaffolded app cannot install until `4.0.0` exists on npm. Neither `scripts/packager/monorepo.mjs` nor `scripts/bump-version.ts` touches that line (confirmed by reading both), so this change moves it by hand from `^3.0.0` to `^4.0.0`.

Inside this repository the only consumer is `backend/`, through `workspace:*`; `frontend/` and `packages/core-front/` never import it.

Rejected alternative: **a dual CJS/ESM build** (`exports` with `require` and `import` conditions). Rejected on two grounds. It doubles the artifact and the test matrix for zero measured consumers — nobody is asking for the CJS half. And a dual package is the standard source of the dual-package hazard: two physical copies of every class, which is precisely the property `pnpm test:peer-singleton` exists to guard and which `core-back-workspace-package` was created to establish.

`packages/core-back/dist` stays untracked (`git ls-files` → 0) and is produced by the package's own `prepare`, so HR-ARTIFACTS-001 state 1 is preserved.

### 7. The generator DECLARES the full specifier; `importManager` infers nothing

Golden rule 1 decides this. `importManager` (`packages/cli/src/generator/utils/code-gen.ts:24`) receives `{ items, path }[]`, groups by `path`, deduplicates the items, sorts, and formats. After this change it does **exactly** that and nothing more:

- It does NOT append `.js`.
- It does NOT decide whether a path names a barrel directory or a file.
- It does NOT consult the file system, the schema, or any heuristic about the shape of the target.

Each of the ~490 call sites states the full specifier it wants: `'@app/<bc>/<module>/domain/index.js'` when it wants the barrel, `'@app/<bc>/<module>/domain/<x>.repository.js'` when it wants the file. A call site that forgets the suffix produces a file that fails `nest build` at that line — visible, at its source, with no net underneath.

Why not centralize the suffix in `importManager` (one edit instead of 490)? Because the generator would then be guessing which of two legal targets the template meant, and the two are indistinguishable from the path string alone: `@app/iam/tag` is a directory with an `index.ts`, `@app/iam/tag/domain/tag.repository` is a file, and both are just strings at that point. Guessing is what golden rule 1 forbids. The constants in `packages/cli/src/generator/domain/config.ts` (`APP_CONTAINER`, `API_CONTAINER`, `AURORA_CORE_BACK`) keep naming containers, never suffixes — `AURORA_CORE_BACK` is a bare package specifier and gains nothing.

Templates that hold a literal relative re-export (`export * from './domain';`) are updated in the same sweep, to `'./domain/index.js'`.

### 8. The codemod: inputs, idempotence, location, fate

**What it is.** One script at `scripts/esm-specifiers/`, run as `pnpm esm:specifiers [--check]`, with its own tests (`pnpm test:esm-specifiers`) and a `README.md`. It rewrites relative and path-aliased specifiers in `backend/src`, `backend/test` and `packages/core-back/src`, and leaves bare package specifiers alone.

**Inputs — reading, not inferring.** Two, and only two:

1. The `paths` map of the package's `tsconfig.json`, which turns an aliased specifier into a candidate absolute path.
2. The file system: if the candidate resolves to a directory carrying an `index.ts`, the specifier becomes `<path>/index.js`; if it resolves to `<path>.ts`, it becomes `<path>.js`.

The distinction between golden rule 1 and this is worth stating, because they look alike and are not. Golden rule 1 constrains what the GENERATOR may guess about a DECLARATION — the YAML and the template say what they want and the generator obeys. The codemod is not generating anything: it is reading a tree that already exists and re-spelling what is already there. There is no intent to infer, only a fact on disk to read.

An unresolvable specifier is **not** rewritten and **not** silently skipped: the run fails, listing every one, so the person sees it. A codemod that quietly passes over what it did not understand is a net over a visible problem.

**Idempotence.** A specifier that already ends in `.js` or `/index.js` is left untouched. A second run over a rewritten tree changes nothing, and `--check` exits non-zero when any specifier still needs rewriting — which is how the tasks verify it rather than asserting it.

**Re-running after a rebase.** `main` keeps receiving dispatched backend work while this branch is open. Catching up is: rebase, resolve conflicts, re-run `pnpm esm:specifiers`, rebuild. That is the whole reason the script is re-runnable.

**Fate: it stays committed.** YAGNI (golden rule 3) forbids building a codemod FRAMEWORK, and none is built — this is one script for one job. It is not deleted at the end of the branch for two reasons: the reviewer needs to read it to trust the largest hunk of the diff (deleting it would leave 11,400 unexplained edits), and it must still run after the last rebase before merge. Its `README.md` states its job, its expiry condition, and that it must not be generalized. It is not wired into any hook or pre-commit path: nothing runs it automatically.

### 9. The harness linter is repaired in the same change, because this change breaks it

Two mechanisms in `scripts/harness-rules/lint-barrels.ts` stop seeing their subject after the sweep. Both were read in the code, not deduced:

- **Resolution.** `resolveWithExtensions` tries `<base>/index.ts`, `<base>.ts`, `<base>`. An explicit `.js` specifier matches none; `classify` then treats the unresolvable specifier as `ok` — "fail-open en cero info". HR-BARRELS-004 would report zero violations over the whole backend while exiting 0.
- **Literal patterns.** `checkAdapterLeakInBarrel` matches `from './adapters'` and a specifier ending `.adapter`; `checkAdaptersImportOutsideCompositionRoots` matches `^@bridges/<bc>/<module>/adapters$`. None matches the explicit form, so both HR-BARRELS-002 anchors go quiet. The third anchor (the BC-barrel ban) inspects the file system and is unaffected.
- **Mock extraction.** `MOCK_RE` matches `jest.mock(` only. Converting 81 files to `vi.mock` removes them from the scanned surface. The frontend already carries 12 `vi.mock` files the linter never saw, so the same one-line extension closes a hole this change would otherwise widen.

Fixing this belongs to this change and not to a follow-up: the regression is caused here, and a guard that quietly switches enforcement off IS a net (golden rule 2). The `.js` → `.ts` mapping is not new machinery — `scripts/packager/monorepo-script-paths.test.mjs` already applies it to the emitted template tree, so the repair follows an idiom the repo has.

`tooling-tests.yml` runs `pnpm test:catalog` on a pull request, path-filtered on `scripts/**`, so this repair is the one part of the change CI actually verifies.

### 10. Order of work inside the single branch

One branch (`task/T-174`), one PR, not staged. The order below exists so that the tree is green as early and as often as possible and each commit is a reviewable unit.

1. **Baselines and early measurements.** Capture the Nest 11 numbers this change will be judged against — unit suites for both packages, the e2e run, the current `hr:lint-barrels` resolved-specifier count — and run the measuring tasks for the unmeasured items of the risk table. Nothing is edited. *(The spike's e2e figure, 228/232, has no baseline behind it; this step creates one.)*
2. **Tooling.** `@nestjs/cli@12` + `typescript@6`, app still CommonJS and still Nest 11 at run time. Tree builds, boots and tests green (probe P8). This is the commit that unlocks step 6.
3. **The codemod, built but not yet applied.** Written test-first against fixture trees, with its `--check` mode and its `README.md`. It is a tool, so it belongs with the tooling: `core-back` uses it one step later, and the backend two steps after that.
4. **`core-back` first.** Its tsconfig, its `"type": "module"`, its 429 relative specifiers (rewritten by step 3's script), its CommonJS-era dependency imports, version 4.0.0. It is the dependency — the backend compiles against its `dist` — so it moves before its consumer. Supervised-only path: an interactive session, never dispatched.
5. **Vitest.** Both packages: configs, the `uuid`/`mime` doubles, the TZ pin, the 81 `jest.mock` → `vi.mock` conversions. `core-back`'s suite goes from 40 failing suites to green at this step, which is the step's own proof.
6. **The backend sweep and the templates together.** The codemod run over `backend/src` and `backend/test`, plus the ~490 generator call sites and the `.eta` templates (test-first, `pnpm cli:test`), in the same unit: the checked-in tree and the generator must agree, and a regen probe at the end of this step is what proves they do. The app is still CommonJS here, so a regression at this point is the sweep's, not ESM's.
7. **The flip.** `"type": "module"` in `backend/package.json`, `nodenext` in its tsconfig, the Nest 11 → 12 dependency set. Small and isolated, because steps 2-6 already absorbed everything else.
8. **Delete the workarounds.** The `eval("import(...)")`, the `jose`/`jwks-rsa` sub-barrel dodges and their comments, the Jest-only `aurora-hub` double, the `require(` and `__dirname` uses. Each `jose` dodge is checked against HR-MODGRAPH-001 before it goes: some sub-barrel imports exist to keep `AuthenticationModule` out of the chain, and those stay.
9. **Lint.** oxlint in both packages with the boundary rules and the updated syntax; ESLint configs deleted.
10. **Harness, docs and skills.** `lint-barrels.ts` and its tests; the six skills and two `CLAUDE.md` files that name Jest; `catalyst-update-skill-registry`; the packager mirror regenerated last, because it mirrors everything above it.

### 11. Rebase strategy against a moving `main`

Rebase, never merge: a merge commit in the middle of an 11,400-line mechanical sweep makes the diff unreadable, which is the one thing this change cannot afford given that no CI verifies it.

- Rebase at the end of each numbered step above, not continuously.
- A conflict inside `backend/src` on an import line is resolved by taking `main`'s version of the file whole and re-running `pnpm esm:specifiers`. Hand-merging a specifier conflict is how a wrong barrel/file choice enters undetected.
- A conflict in `packages/cli/src/templates/**` or in `packages/core-back/src` is resolved by hand — those are not codemod output.
- The packager mirror is never conflict-resolved: it is regenerated with `node scripts/packager/monorepo.mjs` after the rebase settles.
- After every rebase: `pnpm esm:specifiers --check`, the two builds, the two suites, `pnpm hr:lint-barrels`. A rebase that is not followed by that sequence has not been verified.
- Notes recorded before a rebase measure the branch as it was, not `main`. Any premise taken from an earlier step is re-checked after a rebase that moved the files it named.

### 12. Verification plan, given that no CI runs backend tests on a pull request

What CI *does* cover on this PR: `tooling-tests.yml` (the `lint-barrels` repair, via `pnpm test:catalog`), `cli-tests.yml` (the 2,153 template tests), `cli-template-drift-check.yml` (the scaffold mirror), `core-back-tests.yml` (the core package's suite, path-filtered). What it does not cover: the backend's build, unit suite, e2e suite, lint and boot.

Those are run locally and their output is pasted into the PR as evidence, each against the step-1 baseline:

| Evidence | Command | Passing condition |
| --- | --- | --- |
| Backend build | `pnpm --filter aurora-back build` | 0 errors |
| Backend unit | `pnpm --filter aurora-back test` | every collected suite passes with none skipped, matching or exceeding the step-1 baseline count |
| Backend e2e | `pnpm --filter aurora-back test:e2e` | matches the step-1 baseline, not the spike's unbaselined 228/232 |
| Core-back build + unit | `pnpm core:build`, `pnpm core:test` | 0 errors; every collected suite passes with none skipped |
| Lint | `pnpm back:lint`, `pnpm --filter @aurorajs.dev/core-back lint` | core-back exits 0 with 0 findings; backend reports only the `no-unused-vars` errors of the 18 unimplemented `additionalApis` scaffolds; a seeded cross-BC import is flagged |
| Boot | `node dist/src/main.js` against a reachable database | starts with no experimental flag |
| Barrels | `pnpm hr:lint-barrels` | exits 0 AND resolves the same specifier count as the baseline |
| Regen | `catalyst generate` on one module, then build | 0 errors with no hand edit |
| Idempotence | `pnpm esm:specifiers --check` | exit 0 |

The seeded-cross-BC-import check and the resolved-specifier count are in the list for the same reason: a green run whose mechanism stopped working looks identical to a green run. Both gates are proved by making them fail on purpose once.

### 13. `WrapperType<T>` breaks the decorator-metadata cycle a green Vitest run cannot see

**The measured failure.** `node dist/src/main.js` (and `start:dev`, `start:repl`, the native `import()` of `app.module.js` alone) throws `ReferenceError: Cannot access 'IamAccountDto' before initialization` at `iam-user.dto.ts`. `IamUserDto` and `IamAccountDto` import each other for a relation property (`account?: IamAccountDto`), and `emitDecoratorMetadata` reads the referenced class into `design:type` the instant the decorator runs — eagerly, at module-evaluation time. Native ESM's per-binding TDZ throws the moment one side of a two-file import cycle is evaluated before the other side's class declaration completes; CommonJS tolerated the same cycle by handing back a half-filled module object. 41 checked-in DTO files carry 85 such properties (`grep -rlE "type: \(\) => \[?[A-Za-z]+Dto" backend/src/@api --include='*.dto.ts'`); a further 11 files hold the same class reference INSIDE the `@ApiProperty({ type: X })` argument itself (not behind the lazy `() =>` factory the rest of the codebase already uses), which throws for the identical reason one line earlier.

**Why `type: () => X` alone does not cover it.** Swagger's own lazy factory defers *its* read of the class until the module explorer walks the schema, by which point the cycle has resolved — and every affected DTO already uses that form for Swagger. `emitDecoratorMetadata`'s `design:type` is separate, compiler-generated, unrequested metadata attached to the SAME decorated property; it reads the class directly regardless of how the `@ApiProperty()` argument itself is shaped. Fixing the argument does nothing for the metadata, and fixing the metadata (the type annotation) does nothing for an eager argument — both sites had to be found and fixed independently.

**The fix.** `WrapperType<T> = T` (`packages/core-back`, `domain/types/aurora.types.ts`) is an identity alias: TypeScript writes a class name into `design:type` only for a direct class reference in a property's type annotation; for a generic alias it emits `Object`. Wrapping every relation-typed DTO property (`account?: WrapperType<IamAccountDto>`) removes the eager class read with zero runtime effect — `WrapperType<T>` erases to `T` at compile time, so the property's real type, and Swagger's own schema (which reads `@ApiProperty`'s `type:` factory, never `design:type`), are unchanged. The array form is `WrapperType<XDto>[]` rather than `WrapperType<XDto[]>`: both erase `design:type` to a non-class value (`Array` vs `Object`, measured with `tsc --emitDecoratorMetadata`), but `WrapperType<XDto>[]` reads as "an array of wrapped items", matching how every other array-typed property in the same file already reads.

**Every relation property is wrapped, not only the ones observed in a cycle.** Detecting which specific relation sits inside a live cycle would be the generator inferring intent from the shape of the schema graph — golden rule 1 forbids exactly that. The template declares the wrapper unconditionally for every relation-typed property; whether a given pair of modules happens to cycle today is not a fact the generator is allowed to reason about.

**Rejected alternatives:**

- **`import type` for the relation import.** Breaks the *existing* lazy `type: () => X` Swagger reference, which needs the real value, not merely the type, to build the factory closure the module explorer calls later. Trading one working lazy mechanism for a broken one to fix an unrelated eager one is not a fix.
- **Turning `emitDecoratorMetadata` off.** Breaks NestJS's constructor-parameter type inference across the entire application (guards, pipes, every `@Injectable()` with typed constructor parameters) — the option is not scoped to DTOs, and DI privately depends on it.
- **A `| undefined` union on the property (`IamAccountDto | undefined`)** also drives `design:type` to `Object` (measured), but it reads as noise — a property already marked optional (`?:`) gains a redundant union that the next cleanup pass would try to remove, silently reintroducing the crash.
- **Cycle detection inside the generator**, so only the relation properties that actually participate in an import cycle get wrapped. Rejected for the reason above: the generator would be guessing intent from the schema graph's shape, which is inference, not declaration.

**Green Vitest does not prove a boot.** `pnpm exec vitest run test/app.e2e-spec.ts`, which builds the whole `AppModule` through `TestingModule`, passes both before and after this fix — esbuild's transform for `emitDecoratorMetadata` does not reproduce Node's native circular-class TDZ. The entire pre-fix unit and e2e suite was therefore GREEN while the compiled application could not start; the only test that reproduces the defect is a native `node --import` (or an actual `node dist/...` boot) against the real compiler output.

## Risks / Trade-offs

Every item below is UNMEASURED today. Each gets a measuring task early in the plan, before the work that depends on it. None of them gets a fallback designed in advance: if a measurement comes back bad, the run stops and the owner decides. Pre-designing a fallback for a failure that has not happened is the supposition golden rule 3 refuses.

- **TypeScript 6 against the real code** — only probes so far; the spike bumped versions, it did not compile the repo under TS 6 with the full strictness in place. → Measure in step 1: install TS 6 alongside the current toolchain and run `tsc --noEmit` over `backend` and `core-back`. **Decision point:** a non-trivial error class that is not a mechanical fix stops the run and goes to the owner, because TS 6 is not separable from the jump (`@nestjs/schematics@12` peers `typescript >=6.0.0`).
- **Vitest against the real suites** — P6 proved decorator metadata and `vi` on a probe app, not on 243 suites; the 81 `jest.mock` conversions, the global setup and the TZ pin are unproven at scale. → Measure in step 1 on a representative slice: one handler suite, one guard suite with the dual REST/GraphQL context, one suite using fake timers, one using `jest.requireActual`, and one e2e file. **Decision point:** a conversion class with no mechanical equivalent (`jest.requireActual` has one in `vi.importActual`; a Jest-specific API without one does not) goes to the owner.
- **`oxlint --type-aware` finding count on the real code** — unknown against `recommendedTypeChecked`'s current baseline. → Measure in step 1: run oxlint over `backend/src` and `packages/core-back/src` before changing anything and count the findings by rule. **Decision point:** a large count is not automatically a blocker, but the split between "fix now" and "rule disabled with a reason" is the owner's call, not the implementer's.
- **The non-`nest` entry points under `"type": "module"`** — `nest start --watch`, `start:repl`, `ts-node generate-typings`, and the four `tsx scripts/db/*.ts` scripts. → Measure in step 1 on a throwaway copy of the manifest with `"type": "module"` and nothing else changed. **Decision point:** an entry point that needs more than a mechanical fix (for example `ts-node` being unable to run under ESM without a loader flag) goes to the owner before step 6.
- **Native ESM against the CommonJS-era dependencies** — `require('pdfmake')`, `graphql-upload`, the dayjs plugins, lodash, the `nestjs-i18n` loaders and the `@nestjs-modules/mailer` adapters. These are the ones that historically break, and `pdfmake` is the only one already using a literal `require`. → Measure in step 1 with a throwaway ESM script that imports each one the way the application does and exercises the call the application makes (render a one-page PDF, resolve one i18n key, build one mail adapter). **Decision point:** a package with no working ESM entry point goes to the owner — a shim is not proposed from here, because a shim is a net.
- **Whether the scaffold's `package.json` pins `@aurorajs.dev/core-back` by version** — a scaffolded app cannot install until 4.0.0 exists on npm. → Measure in step 1: read the emitted scaffold manifest. **Decision point:** if it pins a version, the publish of 4.0.0 (`pnpm release:core-back`) must be sequenced against the merge, and the owner decides that sequence.
- **The e2e suite has no baseline.** The spike reported 228/232 with one failing suite caused by a test-data collision (`Bounded context name … is already taken`), never compared against Nest 11. → Step 1 establishes the baseline before anything changes; without it, "the e2e suite still passes" is unverifiable.
- **A `main` that keeps moving under an 11,400-line diff.** → Mitigated by Decision 11's rebase discipline, and by the fact that the conflict resolution for the bulk of the diff is "take theirs, re-run the codemod" rather than a judgement call.
- **The reviewer cannot read the diff.** An 11,400-line mechanical sweep buries the ~40 files that carry real decisions. → Mitigated by Decision 10's commit order: the sweep is one commit produced by one script, and the decisions live in commits a reviewer can read on their own.
- **A gate that goes silent looks like a gate that passes.** Applies to `hr:lint-barrels`, to the oxlint boundary rules, and to the codemod's own `--check`. → Each one is proved once by making it fail on purpose, and the evidence goes in the PR (Decision 12).

## Migration Plan

Nothing built from this repository is in production. There is no data migration, no feature flag, no staged rollout, and no compatibility window to keep.

**Deploy.** The change reaches an environment only through the existing path: a push to `environments/**`, where `deploy-unified.yml` runs `pnpm --filter aurora-back test`, `test:e2e` and `build`. That workflow is the first automated run of the backend suite on this code, so its green is the deployment gate.

**Publish.** After merge, a person runs `pnpm release:core-back` and selects `major`, publishing `@aurorajs.dev/core-back@4.0.0`. The backend consumes the package as `workspace:*` and does not wait for it; a freshly scaffolded application does, because the scaffold pins a literal semver range — this change moves that pin from `^3.0.0` to `^4.0.0` so the CLI's own release, which follows core-back's, resolves against a version that exists.

**Rollback.** Revert the pull request. The branch is self-contained: no database schema changes, no migration rows, no published state other than the npm package, which is additive (4.0.0 does not remove 3.0.0).
