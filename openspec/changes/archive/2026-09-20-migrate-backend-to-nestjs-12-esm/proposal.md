## Why

The backend runs NestJS 11 on CommonJS. NestJS 12 ships `@nestjs/core` as `"type": "module"`, and its
official application template (`@nestjs/schematics@12.0.3`, `application/files/ts-esm`) is native ESM with
Vitest and oxlint. Staying on CJS is not a neutral position any more: it is a growing set of workarounds
around a runtime the ecosystem has already left.

The workarounds are already in the tree and they are counted, not estimated:

- `backend/src/main.ts:50-52` wraps a dynamic import in `eval("import('graphql-upload/graphqlUploadExpress.mjs')")`.
  The `eval` exists for one reason — to stop `tsc`/`ts-jest` rewriting the import into `require()`. Under ESM
  the line becomes a plain `await import(...)`.
- 93 files across `backend/src` and `backend/test` carry comments that document an ESM workaround — sub-barrel
  imports chosen to dodge the `jose`/`jwks-rsa` ESM chain (`o-auth-get-jwks.handler.ts:1-4`,
  `queue-registry.providers.ts:19`).
- One spec mock (`aurora-hub` strategy, 7 files) exists only to keep that same chain out of Jest.

Two measurements decide the shape of the migration rather than its desirability:

- **The version bump alone is safe.** In a real-repo spike (versions bumped, app still CJS) `core-back` (`tsc`)
  and `backend` (`nest build`) compiled CLEAN with zero source edits, and backend Jest run with
  `--experimental-vm-modules` matched the Nest 11 baseline exactly: 243/243 suites, 2150/2150 tests. The Nest 12
  / GraphQL 14 / Apollo 14 API surface this project uses did not break.
- **Jest cannot come along without a flag.** Probe P2: Jest 30.5.2 + ts-jest against `@nestjs/testing@12` with
  no flag fails with `Must use import to load ES Module`; `jest-runtime` gates on
  `vm.SourceTextModule.prototype.hasAsyncGraph`, which Node exposes only under `--experimental-vm-modules`. The
  CJS branch of the official template keeps Jest precisely by running it as
  `node --experimental-vm-modules ./node_modules/jest/bin/jest.js`. That is the workaround this change refuses.

Now, because the two costs that dominate the migration are both one-shot and both measurable today: ~11,400
import specifiers to rewrite (mechanical, scripted) and ~490 generator call sites to make explicit. Neither
gets cheaper by waiting, and every module generated in the meantime adds to the second.

Backlog task: **T-174** (tier:complex, lane:frontier, path:sdd, mode:supervised, bc:framework).

## What Changes

**Runtime and toolchain**

- `backend/package.json` gains `"type": "module"`; `backend/tsconfig.json` moves to `module: nodenext`,
  `moduleResolution: nodenext`, `resolvePackageJsonExports: true`, `target: ES2023`.
- NestJS 11 → 12 across the whole dependency set, with the peer-compatible versions measured on npm:
  `@nestjs/common|core|platform-express|testing|websockets|platform-socket.io` 12.0.3, `@nestjs/cli` 12.0.3,
  `@nestjs/schematics` 12.0.3, `@nestjs/graphql` 14.0.1, `@nestjs/apollo` 14.0.1, `@nestjs/axios` 12.0.1,
  `@nestjs/bullmq` 12.0.0, `@nestjs/cache-manager` 12.0.0, `@nestjs/config` 12.0.0, `@nestjs/event-emitter`
  12.0.1, `@nestjs/jwt` 12.0.2, `@nestjs/passport` 12.0.0, `@nestjs/schedule` 12.0.2, `@nestjs/serve-static`
  12.0.0, `@nestjs/swagger` 12.0.1, `@nestjs/throttler` 6.7.0, `nest-winston` 2.0.0.
  `@nestjs-modules/mailer` and `nestjs-i18n` stay at their current versions — their peers already admit 12.
- **BREAKING (environment):** TypeScript 5.9 → 6.0. `@nestjs/schematics@12` declares `peer typescript >=6.0.0`;
  TS 6 is not separable from the jump. TS 6 deprecates `baseUrl` (TS5101) and the repo has ZERO `baseUrl`, so
  that deprecation costs nothing here.
- Build stays `nest build` (tsc). Vite is not adopted as a build tool; it arrives only as Vitest's engine.

**Test runner**

- Jest → **Vitest 4** in `backend` and `packages/core-back`, with `vite-tsconfig-paths` for the five path
  aliases. The inline `jest` block in `backend/package.json`, `backend/test/jest-e2e.json`,
  `backend/test/jest-global-setup.ts` and the inline `jest` block in `packages/core-back/package.json` are
  replaced by `vitest.config.ts` / `vitest.config.e2e.ts`. The 81 files calling `jest.mock` move to `vi.mock`.
  The `moduleNameMapper` doubles for `uuid`, `mime` and `mime/lite` are deleted rather than ported: Vitest
  loads both packages as real ESM with no double needed, and `backend/test/mocks/` goes away with them.

**Linter**

- ESLint → **oxlint** in `backend` and `packages/core-back`. `backend/eslint.config.mjs` and
  `packages/core-back/eslint.config.mjs` are removed. HR-BRIDGES-002's `eslint-plugin-boundaries` configuration
  is carried over onto oxlint's `jsPlugins`, and `packages/core-back`'s `no-restricted-imports` block on
  `@app/*`, `@api/*`, `@bridges/*`, `@config/*` and `**/backend/src/**` is carried over too.

**Import specifiers**

- Every relative and aliased import in `backend/src` and `packages/core-back/src` becomes an explicit ESM
  specifier: `./x.js` for a file, `./x/index.js` for a barrel directory. Counted today: 3,785 relative imports
  in `backend/src` (0 with `.js`), 7,187 alias imports (2,833 at a barrel directory, 4,337 at a file), 429
  relative imports in `packages/core-back/src`.
- The rewrite is performed by a **one-shot, re-runnable codemod** committed with the change, not by hand.

**Generator**

- The 89 `.eta` backend codegen templates and the ~490 call sites that hand-build an import path
  (`it.config.APP_CONTAINER` 319, `AURORA_CORE_BACK` 71, others) declare the full explicit specifier at the
  call site. `importManager` (`packages/cli/src/generator/utils/code-gen.ts:24`) keeps formatting and
  deduplicating and gains no inference.
- The scaffold mirror `packages/cli/src/templates/backend/application/` (310 tracked files, byte-identical to
  `backend/`) is regenerated by `scripts/packager/monorepo.mjs`.

**Core package**

- **BREAKING (published API):** `@aurorajs.dev/core-back` becomes ESM-only, no dual build. This PR leaves
  `version` at `3.0.0`; `pnpm release:core-back` bumps it to **4.0.0** (major) after the merge. Only the
  backend consumes it; `frontend/` and `packages/core-front/` do not import it.

**Workarounds removed**

- The `eval("import(...)")` in `main.ts`, the `jose`/`jwks-rsa` sub-barrel dodges and their explanatory
  comments, the `aurora-hub` strategy mock that exists only for Jest, and the `require()` / `__dirname` uses
  listed in Impact.

**Harness enforcement repaired in the same change** (both measured against the code, both regressions this
change would otherwise introduce silently):

- `scripts/harness-rules/lint-barrels.ts` resolves a specifier by trying `<base>/index.ts`, `<base>.ts` and
  `<base>` (`resolveWithExtensions`, lines 248-256). An explicit `.js` specifier matches none of them, and
  `classify` treats an unresolvable specifier as `ok` — "fail-open en cero info", line 393. After the rewrite,
  HR-BARRELS-002 (blocking) and HR-BARRELS-004 would report zero violations over the whole backend while
  appearing to pass.
- The same linter extracts mock specifiers with `MOCK_RE = /jest\.mock\(…/` only. Moving 81 backend files to
  `vi.mock` removes them from that surface. The frontend already has 12 `vi.mock` files the linter does not
  see, so the extension closes a hole this change would otherwise widen by 81 files.

**Out of scope**

- `frontend/` and `packages/core-front/` — untouched, including the frontend's Angular ESLint.
- The CLI's own test runner: `packages/cli` keeps Mocha + Chai (2,153 tests). Only the backend codegen
  templates and the scaffold mirror change.
- Application-level ESM for anything other than `backend/` and `packages/core-back/` — `scripts/`, `.claude/`
  and the harness CLIs keep running under `tsx` exactly as they do today.
- Adopting Vite as the backend build tool.
- `catalyst generate --tests`: no `.spec.ts` template exists today and this change does not create one.

## Capabilities

### New Capabilities

- `backend-nestjs-12-esm`: the verifiable contract of the migration — the backend and `@aurorajs.dev/core-back`
  compile, boot and test as native ESM on NestJS 12 + TypeScript 6 under Node's own loader; every relative and
  aliased specifier is explicit; `pnpm --filter aurora-back test` runs Vitest; `lint` runs oxlint with the
  cross-BC boundary rules intact; and the CJS-era workarounds are gone rather than ported.

### Modified Capabilities

- `backend-module-generator`: every generated backend import specifier is explicit and declared in full at the
  template call site, so a freshly generated module compiles under `nodenext` with no hand edit.
- `barrels-lint-guard`: the linter resolves an explicit `.js` / `/index.js` specifier back to the `.ts` file
  that backs it, and extracts `vi.mock` specifiers alongside `jest.mock`, so its verdict survives the rewrite
  and the runner swap instead of failing open.

## Business rules affected

None.

The 86 rules in `blueprint/business-rules-index.json` are domain invariants bound to aggregate paths under
`backend/src/@app/<bc>/**`, `backend/src/@api/<bc>/**`, `backend/src/@bridges/<bc>/**` and the corresponding
frontend apps. This change edits those files to rewrite import specifiers and to delete CJS workarounds, and
it carries three behaviour fixes the new linter exposed, each with its test: `northwind-sap-auth` awaits the
cache eviction before the retry after a 401; the SAP `BusinessPartner` projector rejects a key that is
neither a string nor a number; `tools-key-value` rejects an object or an array where it stored the literal
`[object Object]`. No catalogued rule covers any of the three (`blueprint/northwind`, `blueprint/sap-integration` and
`blueprint/tools` hold rules for `shipment`, `sap-event-log` and `custom-field` only). Nothing in the catalog is
contradicted, extended or derogated, and no new rule is declared.

## Harness rules applicable

- **HR-BARRELS-002** (blocking) — COMPLY. The rewrite changes the FORM of the specifier only; a barrel import
  stays a barrel import (`@app/<bc>/<module>/index.js`) and no deep path to an implementation file is
  introduced. The change also repairs the linter that enforces the rule, so compliance stays measurable instead
  of silently unmeasured.
- **HR-BARRELS-004** (informational) — COMPLY. Same reasoning; sub-barrel imports keep their sub-barrel target,
  now written `.../domain/ports/index.js`.
- **HR-BRIDGES-002** (blocking) — COMPLY. No cross-BC dependency is added, moved or removed. The boundary check
  itself moves from `eslint-plugin-boundaries` under ESLint to the same plugin under oxlint's `jsPlugins`;
  probe P9 confirms a cross-BC import is still flagged both by alias and by relative path.
- **HR-ACL-001** (blocking) — COMPLY. No `as unknown as` is introduced; the codemod edits specifiers, never
  types.
- **HR-CODEGEN-001** (blocking) — COMPLY. The codemod edits generated files IN PLACE, which is exactly what the
  rule licenses; no parallel or shadow module is created.
- **HR-MODULES-001** (blocking) — COMPLY. No `@api/**/*.module.ts` gains a parallel sibling; the files change
  only in their import lines.
- **HR-MODGRAPH-001** (blocking) — COMPLY. `authentication.module.ts` keeps its `imports` array untouched. The
  sub-barrel imports that exist to keep `AuthenticationModule` out of the chain are preserved as sub-barrel
  imports; only the `jose`/`jwks-rsa` dodges, which are ESM workarounds and not module-graph protections, are
  removed — each one is checked against this rule before deletion.
- **HR-FLOWS-001** (blocking) — COMPLY. Protocol-flow structure and composite-handler dispatch are untouched.
- **HR-PERSISTENCE-001** (blocking) — COMPLY. No write handler's delta computation is touched; `Obj.diffAtomic`
  call sites change only in their import line.
- **HR-PORTS-001** (blocking) — COMPLY. No app-coupled code moves into `@aurora`; no port/adapter wiring
  changes.
- **HR-MODES-001** (informational) — COMPLY. The session runs in Framework mode, which is where a generator and
  core-package change belongs; the codemod is a one-shot means for this change, not a defensive generalization.
- **HR-ARTIFACTS-001** (informational) — COMPLY. `packages/core-back/dist` stays untracked (`git ls-files` → 0)
  and is produced by the package's own `prepare`; the scaffold mirror stays tracked WITH its drift gate
  (`.github/workflows/cli-template-drift-check.yml`) and is regenerated by the packager, never hand-edited.

No rule is violated, so no halt applies.

## Architectural Artifact Gate

Four new conventions. Each is presented with its evidence, its conflict check against what exists today, its
architectural impact, and where a future AI run finds how to use it. Approval of this proposal is the consent
required by the gate.

### (a) Vitest as the test runner for `backend` and `packages/core-back`

**Reason, with evidence.** Probe P2: Jest 30.5.2 + ts-jest against `@nestjs/testing@12` with no flag fails
`Must use import to load ES Module`; `jest-runtime` gates on `vm.SourceTextModule.prototype.hasAsyncGraph`,
which Node exposes only under `--experimental-vm-modules`. The real-repo spike confirms the flag works (243/243
suites, 2150/2150 tests) — and that is the measurement that makes it a WORKAROUND rather than an option: the
suite passes only because a flag is pinned to every invocation, in `package.json`, in CI, in every ad-hoc run
and in every agent prompt that types a test command. `packages/core-back` fails with AND without the flag: its
`tsconfig.json` (`module: commonjs`, `moduleResolution: node`) plus its inline ts-jest override force CommonJS
and 40 suites die on `ReferenceError: exports is not defined`. Probe P6: Vitest 4.1.11 / Vite 8.3.0 with the
official template config and no SWC plugin resolves constructor injection (decorator metadata is emitted) and
`vi` works.

**Conflict check, mechanism by mechanism.**

- *Jest with `--experimental-vm-modules`.* Covers the need and is what the official CJS template does. Rejected
  as the project's runner because it makes a Node experimental flag a permanent part of every test command;
  `scripts/backlog/guards.ts:436` (`ALLOWED_TEST_SCRIPT = /^(?:test|cli:test|test:[\w-]+)$/`) accepts only a
  package script name, so the flag would have to live inside the script — where it is invisible to the person
  reading the failure. It also does not fix `core-back`, whose failure is its CJS tsconfig, not the flag.
- *Vitest already in this repository.* The frontend runs Vitest (Angular 22, `@angular/build:unit-test`). So
  Vitest is not a new tool in the monorepo — it is an existing tool extended to a second stack. What is new is
  that the BACKEND changes runner.
- *node:test + tsx.* The runner the tooling scripts use (`pnpm test:backlog`, `test:catalog`, …). Rejected: it
  has no module mocking, and the backend suite has 81 files that mock modules and 190 `jest.fn` files. Porting
  those to hand-written doubles is a rewrite of the suite, not a runner swap.
- *No change.* Not available: Jest does not run against `@nestjs/testing@12` without the flag, measured.

**Impact on the architecture.** The monorepo ends with two runner families instead of three: Vitest
(frontend, backend, core-back) and node:test + tsx (tooling scripts, and `packages/cli`'s own Mocha suite
stays). `scripts/backlog/guards.ts`'s allowed-test-script regex already admits `test`, so the default
`Test command: pnpm --filter aurora-back test` for dispatched backend work keeps working unchanged. The
81-file `jest.mock` → `vi.mock` conversion is a one-time cost inside this change. Two measured traps apply and
are carried into the design: `vi.mock` leaks between files when `isolate: false`, and a `TZ` assignment inside
an `it()` is inert — the `TZ=Europe/Madrid` pin currently in `backend/test/jest-global-setup.ts` must land in
Vitest's own setup, not in a test body.

**Where the usage docs live.** `backend/.claude/skills/catalyst-backend-testing/SKILL.md` is the file an agent
reads before writing any backend test; it mentions Jest 14 times and is rewritten in this change.
`packages/core-back/CLAUDE.md`'s Testing section (Jest 30 with ts-jest, `toThrow`, virtual mocks) is rewritten
too. Three more skills carry incidental Jest references that are corrected in the same pass
(`catalyst-provider-composition` 8, `catalyst-project-structure` 8,
`catalyst-cross-bounded-context-ports` 1), as do `.claude/skills/catalyst-backlog/SKILL.md` (5) and
`worker-system-prompt.md` (2). Every SKILL.md edit is followed by `catalyst-update-skill-registry`.

### (b) oxlint as the linter for `backend` and `packages/core-back`

**Reason, with evidence.** The official Nest 12 ESM template ships `lint: oxlint --type-aware src/ test/` with
`oxlint ^1.58.0` and `oxlint-tsgolint ^7.0.2001`, and no ESLint at all. The project's stated goal for T-174 is
to be as close as possible to that template with no workarounds. The one thing the project cannot lose is
HR-BRIDGES-002's cross-BC boundary enforcement, and probe P9 measured it surviving: oxlint ^1.58 with
`jsPlugins: ["eslint-plugin-boundaries"]` and the typescript `import/resolver`, under `"type": "module"` and
TS 6, flags a cross-BC import both by alias and by relative path.

**Conflict check, mechanism by mechanism.**

- *ESLint flat config as it stands.* `backend/eslint.config.mjs` declares `sourceType: 'commonjs'` (line 22) —
  the file states the module system this change removes. It would have to be edited regardless.
- *`eslint-plugin-boundaries` (HR-BRIDGES-002).* NOT dropped: it is carried over onto oxlint's `jsPlugins` with
  its six element types and three rule groups. The current plugin release warns that this project's rule syntax
  is deprecated (`element-types` → `dependencies`, `rules` → `policies`, `mode: full` → `partialMatch: false`,
  tuple selectors, `${…}` → `{{…}}`); it still works, and the design decides whether to update the syntax in
  this change.
- *`scripts/harness-rules/lint-barrels.ts` (HR-BARRELS-002/004).* A SEPARATE mechanism, not an ESLint plugin —
  it keeps running as `pnpm hr:lint-barrels` on its three surfaces (PostToolUse hook, pre-commit staged lint,
  full run). Unaffected by the linter swap; affected by the SPECIFIER change, which is why it is repaired here.
- *`tseslint.configs.recommendedTypeChecked` + prettier.* `--type-aware` is oxlint's counterpart. The finding
  count on this repository is UNMEASURED and gets an early measuring task; prettier formatting is untouched by
  either linter.
- *Keeping ESLint and skipping oxlint.* Possible, and it would cost nothing today. Rejected because the stated
  goal is template parity: keeping ESLint means keeping a second lint stack whose only justification is that it
  was there first — the "existing code is context, not law" case.

**Impact on the architecture.** The monorepo ends with two linters: Angular ESLint in `frontend/`
(out of scope, unchanged) and oxlint in `backend/` + `packages/core-back/`. `packages/cli` keeps its own oclif
ESLint (`pnpm lint` via `posttest`) — out of scope. The `lint` script name is unchanged in both packages, so
nothing that calls `pnpm back:lint` or `pnpm --filter @aurorajs.dev/core-back lint` needs to know.

**Where the usage docs live.** `backend/CLAUDE.md` and `packages/core-back/CLAUDE.md` (its Commands section
names `pnpm run lint` as "Lint with autofix"). The boundary-rule configuration itself is documented where it
lives, beside the oxlint config, because that is the file the next reader opens when a cross-BC import is
flagged.

### (c) Explicit import specifiers as the import convention for hand-written AND generated backend code

**Reason, with evidence.** Probe P3: an ESM app on Nest 12 / CLI 12 / TS 6 importing `'@app/iam'` without an
extension fails compilation with TS2307 — even though the emit still rewrote it to `"./@app/iam/index.js"` and
the app booted. Probe P4: the same app with `'@app/iam/index.js'` and `'@app/iam/tag/tag.service.js'` compiles
with 0 errors and boots. Probe P5: the shortcut — `module: esnext` + `moduleResolution: bundler`, specifiers
left extensionless — compiles and then DIES at boot with `ERR_UNSUPPORTED_DIR_IMPORT`. There is no
configuration that buys extensionless specifiers on a native-ESM Node runtime.

**Conflict check, mechanism by mechanism.**

- *`moduleResolution: bundler`.* Measured and rejected (P5): it moves the failure from compile time to boot
  time, which is the opposite of what the project wants.
- *A runtime resolver hook or a loader shim.* Refused by golden rule 2 — a net over a visible problem. With
  explicit specifiers, `tsc` fails at the line that is wrong; with a shim, it never fails and the wrong line
  stays.
- *Path aliases.* Unchanged and unaffected. The Nest template supports `paths`; the five aliases (`@api/*`,
  `@app/*`, `@aurora/*`, `@bridges/*`, `@config/*`) stay exactly as they are — only the tail of each specifier
  gains `.js` or `/index.js`.
- *HR-BARRELS-002/004.* Unaffected in substance: the rule governs WHICH target a specifier may name, not how
  the target is spelled. Its LINTER is affected and is repaired in this change.

**Impact on the architecture.** The convention binds two producers that must not diverge: a human editing
`backend/src` and `catalyst generate` emitting into it. Under golden rule 1 the generator DECLARES: each of the
~490 template call sites states its full path (`.../domain/index.js` vs `.../x.repository.js`), and
`importManager` guesses nothing — it keeps grouping by path, deduplicating items and sorting, exactly as today.
Templates that hold literal relative re-exports (`export * from './domain';`) are updated the same way. The
`.origin` reconciliation is what absorbs the rewrite on already-generated modules: `backend/` has 0 `.origin`
files today, and 2,715 of the 3,452 files in `backend/src` carry the `@aurora-catalyst-generated` header.

**Where the usage docs live.** `backend/.claude/skills/catalyst-project-structure/SKILL.md` (the file an agent
reads before creating any file under `backend/src/@(api|app|aurora|bridges)/`), `packages/cli/CLAUDE.md` for
the generator side, and the delta spec of `backend-module-generator` for the emitted contract.

### (d) The one-shot re-runnable codemod

**Reason, with evidence.** ~11,400 specifiers (3,785 + 7,187 in `backend/src`, 429 in `packages/core-back/src`)
cannot be rewritten by hand, and the branch will sit alongside a `main` that keeps receiving dispatched work,
so the rewrite must be repeatable on demand after every rebase.

**Conflict check, mechanism by mechanism.**

- *`ts-morph` / `tsc` codemods elsewhere in the repo.* The generator already uses `ts-morph` code-writers
  (`packages/cli/src/generator/engine/code-writer/code-writer.ts`). That is the generator's own machinery for
  emitting, not a repo-wide codemod facility; nothing exists today that rewrites the checked-in tree.
- *A permanent codemod framework.* Refused by golden rule 3 (YAGNI). The script is a means for THIS change. Its
  fate — deleted at archive or kept — is decided in `design.md`, with the reason written down.
- *Doing it in the generator and regenerating.* Does not cover the 737 hand-written files in `backend/src`
  (`@aurora` 123, `@bridges` 126, `@config` 20, root 6, `@api` 83, `@app` 379) or
  any of `packages/core-back/src`, which the generator never emits.

**Impact on the architecture.** One script, committed with the change, exercised by tests before it touches the
tree (TDD is mandatory for it). Its inputs are the tsconfig `paths` map and the file system — the disk tells it
whether an existing target is a directory with an `index.ts` or a file. That is READING, not inferring intent:
golden rule 1 constrains what the GENERATOR may guess about a declaration, and the codemod is not generating,
it is reading the tree that already exists. It must be idempotent, so a second run over an
already-rewritten tree is a no-op.

**Where the usage docs live.** A `README.md` beside the script stating what it does, how to re-run it after a
rebase, and what it must NOT be extended into; plus the design decision recorded in this change's `design.md`.

## Impact

**`backend/`** — `package.json` (`type`, deps, every `test*` script, `lint`), `tsconfig.json`,
`tsconfig.build.json`, `nest-cli.json`, new `vitest.config.ts` + `vitest.config.e2e.ts`, removed
`eslint.config.mjs` / `test/jest-e2e.json` / `test/jest-global-setup.ts` (its `TZ=Europe/Madrid` pin moves),
`test/mocks/` (deleted — its `moduleNameMapper` doubles are unneeded under Vitest's native ESM loading).
All 3,452 files in `src` and every spec in
`test` for their import lines. CJS idioms to convert: `const pdfMake = require('pdfmake')`
(`pdfmake-renderer.service.ts:9`); `__dirname` in `tools-load-procedures.service.ts:44`,
`tools-load-migrations.service.ts:47`, `app-version.provider.ts:71`, `pdfmake-renderer.service.ts:48`,
`mailer-client.module.ts:27`, `drizzle-migrations.module.ts:39`; the dayjs plugin imports in `main.ts:6-12`;
8 `require(` in `src` specs, 16 deferred `require()` in `test` e2e specs, 2 `import x = require(...)`,
`__dirname` in 4 more specs. `graphql:types` (`ts-node generate-typings`), `test:debug`
(`-r tsconfig-paths/register -r ts-node/register`), `start:repl` and the four `tsx scripts/db/*.ts` entry
points all need re-verification under `"type": "module"`.

**`packages/core-back/`** — `package.json` (`type: module`, `exports`, the Jest block; `version` stays `3.0.0`,
bumped to `4.0.0` at release), `tsconfig.json` (currently `module: commonjs`, `moduleResolution: node`),
`eslint.config.mjs` removed, 214
source files for their 429 relative imports, and its direct imports of CJS-era packages (lodash 4, dayjs +
plugins 11, uuid 1). **Supervised-only path** (`SUPERVISED_ONLY_PATHS`, `scripts/backlog/guards.ts`).
`.github/workflows/core-back-tests.yml` runs `pnpm --filter @aurorajs.dev/core-back test` on PR and follows the
runner.

**`packages/cli/`** — 89 `.eta` templates under `src/templates/codegen/backend/**`, the ~490 call sites that
build an import path, `src/generator/domain/config.ts` if new constants are needed, and the scaffold tree
`src/templates/backend/application/` (310 tracked files) regenerated by `scripts/packager/monorepo.mjs`. The
CLI's own 2,153 Mocha tests assert emitted import lines with string `.include`, so they move with the
templates. `packages/cli` is NOT a workspace member: `pnpm --dir packages/cli install`, then `pnpm cli:test`.
`.github/workflows/cli-tests.yml` and `cli-template-drift-check.yml` both gate on PR.

**Harness** — `scripts/harness-rules/lint-barrels.ts` (`resolveWithExtensions`, `MOCK_RE`) and its test suite;
covered on PR by `tooling-tests.yml` via `pnpm test:catalog`, path-filtered on `scripts/**`.

**Skills and docs** — `backend/.claude/skills/catalyst-backend-testing/SKILL.md`,
`catalyst-provider-composition`, `catalyst-project-structure`, `catalyst-cross-bounded-context-ports`;
`.claude/skills/catalyst-backlog/SKILL.md` and its `worker-system-prompt.md`; `backend/CLAUDE.md`;
`packages/core-back/CLAUDE.md`. Every edit is followed by `catalyst-update-skill-registry`.

**Verification** — NO workflow runs backend tests or the backend build on a pull request.
`deploy-unified.yml` runs `pnpm --filter aurora-back test`, `test:e2e` and `build` only on push to
`environments/**`. Verification of this change is therefore LOCAL, with its evidence recorded in the PR.

**Release ordering** — after merge, `pnpm release:core-back` (major bump) publishes
`@aurorajs.dev/core-back@4.0.0`. The scaffold pins the dependency by literal semver
(`packages/cli/src/templates/backend/application/package.json:32`, moved by this PR from `^3.0.0` to
`^4.0.0`), so a freshly scaffolded app cannot install until that publish happens, and the CLI's own release
follows core-back's. The backend itself consumes the package as `workspace:*` and is unaffected by the
publish timing.

**Not affected** — `frontend/`, `packages/core-front/`, `blueprint/` schemas, the Drizzle migrations, the
business-rules and harness-rules catalogs, the dispatcher (`scripts/backlog/`) beyond the doc edits named above.
