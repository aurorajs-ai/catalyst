## Context

See proposal.md (Why) for the motivation. The facts the approach rests on:

- `scripts/packager/monorepo.mjs` copies `blueprint/business-rules-index.json` explicitly and
  `docs/business-rules/INDEX.md` through the `docs/**` glob. `normalizeGeneratedTimestamps()` then
  reads BOTH catalog indexes unconditionally, so removing a file from the copy without removing it
  from that function crashes the publish.
- `scripts/business-rules/generate-index.ts` resolves the root through `findRepoRoot()` (the first
  `package.json` named `aurora-catalyst`, which the scaffold keeps) and globs
  `blueprint/*/business-rules/*.md`. Measured 2026-10-20 on a tree with zero rule files: exit `0`, an
  index with 0 rules and an `INDEX.md`.
- The prompt hooks fail open on a missing index (`scripts/_catalog-runtime/catalog-index.ts`);
  `br:check`, `br:audit` and `br:validate:citations` fail closed (`check-core.ts` `loadIndex`,
  `validate-citations.ts`).
- The frontend navigation i18n fragment is the precedent for a package sidecar: the publisher writes
  `templates/frontend/navigation-i18n/<folder>/`, and `addFrontPackage` reads it for
  `members ?? [packageFolder]` after copying the template trees.
- `addPackage` (`add-package.handler.ts`) validates the workspaces, then runs the injectable
  `back` and `front` runners. Every handler runs with the monorepo root as `process.cwd()` and joins
  `backend/` or `frontend/` itself.
- `newMonorepo` runs: render → `bootstrapScaffoldRepository` (the `aurora/scaffold` commit) →
  `pnpm install` (with a clean env, `NODE_OPTIONS` removed) → `.env` copy → GraphQL codegen.
- `cli-template-drift-check.yml` regenerates the mirror and fails on
  `git status --porcelain -- packages/cli/src/templates/{backend,frontend,monorepo}`; its `paths:`
  filter is kept in lockstep with `copyMonorepo()` by `drift-check-paths.test.mjs`.
- `packages/cli` builds with `shx cp -r src/templates dist/`, so any new folder under
  `src/templates/` reaches the published tarball with no `files` change.

## Goals / Non-Goals

**Goals:**

- The business-rules index of a project is always generated in that project, from that project's
  `.md` files.
- The sidecar is a generated mirror under the existing drift gate.

**Non-Goals:**

- No change to `catalyst upgrade`, to the business-rules scripts, or to the pre-commit hook.
- No check for a missing `pnpm`, a missing `br:generate` script or a missing `blueprint/` directory: a
  failure surfaces from the command that hits it.
- No migration of existing projects (`tradichem-pp-aurora` is adapted by hand).

## Decisions

### D1. The scaffold mirror stops emitting both index files

`copyMonorepo()` drops the `blueprint/business-rules-index.json` glob and adds
`docs/business-rules/INDEX.md` to its `ignore` list. The `docs/**` glob stays, so `_schema.json`,
`README.md`, `ARCHITECTURE.md` and `MIGRATION.md` keep shipping. `normalizeGeneratedTimestamps()`
keeps only the two harness-rules files.

Alternative rejected: keep shipping an empty index. It would still enter `aurora/scaffold`, and every
`catalyst upgrade` would then merge a scaffold-owned empty file against the project's real index — the
conflict the proposal removes.

### D2. `catalyst new` runs `pnpm br:generate` right after `pnpm install`

The step runs at the project root with the same clean env as the install, before the `.env` copy and
the codegen. It cannot run earlier: `br:generate` is a `tsx` script and `tsx` arrives with the
install. Because it runs after `bootstrapScaffoldRepository`, its output lands in the working tree of
`main` and never in `aurora/scaffold` — the same position as `pnpm-lock.yaml`.

The command is one shared function, `regenerateBusinessRulesIndex(monorepoRoot)`, in
`handler-utils.ts`, used by both `newMonorepo` and the `catalyst add` step (D4). It runs
`execFileSync('pnpm', ['br:generate'], { cwd: monorepoRoot, env, stdio: ['ignore', 'ignore', 'inherit'] })`,
with `env` built inside it from `process.env` without `NODE_OPTIONS` (in dev mode that is the ts-node
loader, which breaks the project's `tsx`) and stdout ignored so the script's progress does not
interleave with the `catalyst add` spinner. One function
means one place where the working directory is decided, which is the one thing that can go wrong
here: every other handler works inside `backend/` or `frontend/`.

### D3. The sidecar lives at `packages/cli/src/templates/backend/business-rules/<bc>/`

Placement: under `templates/backend/`, keyed by bounded context like
`templates/frontend/navigation-i18n/<folder>/`. Reasons:

- `templates/backend` is already one of the three roots the drift gate compares (HR-ARTIFACTS-001
  COMPLY), so the sidecar needs no change to the gate's `git status` scope.
- Every catalog package declares the `back` half (`authorization-code` is back-only, none is
  front-only), so the backend publisher of a package always exists and is the natural writer.

`frontend/` was the alternative: it works for the drift gate too, but a back-only package would then
depend on a frontend publisher to ship its rules.

Builder: a new helper `scripts/packager/lib/business-rules-sidecar.mjs`, exported from
`lib/index.mjs`, beside `navigation-i18n.mjs`:
`writeBusinessRulesSidecar({ boundedContext, sourceRoot = 'blueprint', outRoot = 'packages/cli/src/templates/backend/business-rules' })`.
It removes `<outRoot>/<bc>/`, then, when `<sourceRoot>/<bc>/business-rules/` exists, writes its `*.md`
files into `<outRoot>/<bc>/` through `stripImplementaSections`, which removes every `### Implementa`
section (heading up to the next `## `/`### ` heading or end of file; the rest is byte-identical): its
evidence paths resolve only in aurora-catalyst and would make `br:validate` warn in every consumer
project. It writes nothing when the directory does not exist. Removing
first is what makes a deleted rule leave the mirror: `copyToCLI` only cleans each package's own tree,
and a stale `.md` left behind would be committed and invisible to the drift gate.

Callers: the backend publisher of each bounded context a catalog package installs — `iam.mjs`,
`o-auth.mjs`, `tools.mjs`, `production-planning.mjs`, `reporting.mjs`, `queue-manager.mjs` and
`authorization-code.mjs` — each with its own bounded context. `hub.mjs` does not call it: `hub` is in
no catalog package. Calling it for `queue-manager` and `authorization-code`, whose bounded contexts
have no rules today, keeps selection by directory exact: a bounded context that gains rules ships them
on the next publish without anyone remembering to add a call. The "no directory, no folder" branch is
the declared selection rule, not a safety net.

Alternative rejected: one dedicated publisher with a hardcoded list of bounded contexts. It duplicates
the catalog in `config.ts` (which a `.mjs` script cannot import) and drifts from it silently.

Drift gate paths: `cli-template-drift-check.yml` drops `'blueprint/business-rules-index.json'` and adds
`'blueprint/*/business-rules/*.md'`, so a rule-only pull request triggers the gate. The helper exports
that glob as a constant (`BUSINESS_RULES_SOURCE_GLOB`) and `drift-check-paths.test.mjs` asserts the
workflow lists it, the same lockstep it already enforces for `copyMonorepo()`.

### D4. `catalyst add` installs the rules after both halves, then always regenerates

`addPackage` gains a third injectable step in its runners object, `businessRules`, with the same
signature as the half runners (`(definition, flags) => Promise<string | undefined>`). It runs after
the `back` and `front` runners, so a failing half skips it, and its message joins the half messages.
The interface is renamed from `PackageHalfRunners` to `PackageRunners`, since one entry is no longer a
half.

The default, `installPackageBusinessRules(definition, flags, regenerate = regenerateBusinessRulesIndex)`
in `add-package.handler.ts`:

1. resolves the monorepo root from `process.cwd()` (`addPackage` has already validated it);
2. for each bounded context in `members ?? [packageFolder]`, when
   `templates/backend/business-rules/<bc>/` exists, copies it with `copyDirRecursive` into
   `<root>/blueprint/<bc>/business-rules/` honoring `--force`, collecting the skipped paths;
3. calls `regenerate(root)`;
4. returns a skip notice when files were skipped without `--force`, naming the business-rule files.

Always regenerate, even when nothing was copied: the index is a pure function of the `.md` on disk,
so running it is always correct, and the step has no branch to test. Skipping it when nothing was
copied would save one `tsx` run per `catalyst add` — a cost nobody has measured as a problem — at
the price of a branch whose wrong case leaves a stale index.

The step lives in `addPackage`, not in a half handler, because it writes `blueprint/` at the monorepo
root, which belongs to neither half.

### D5. Test strategy (TDD)

Every implementation task is preceded by its failing test.

- Packager, `node --test` via `pnpm test:packager` (scoped: `node --test <file>`):
  - `scripts/packager/lib/business-rules-sidecar.test.mjs` runs the real helper on a tmp tree:
    copy of the `*.md` without `### Implementa` sections (`stripImplementaSections` has its own cases), no folder for a bounded context without rules, a stale file removed on
    re-publish.
  - `scripts/packager/monorepo-mirror-artifacts.test.mjs`: the business-rules normalization tests are
    replaced by "neither index file is emitted" and "the other four `docs/business-rules/` files
    are"; the harness normalization tests stay.
  - A mirror-level assertion over the committed `templates/backend/business-rules/`: exactly the
    folders `iam`, `o-auth`, `production-planning`, `reporting`, `tools`, each with the source file
    names, identical once `### Implementa` sections are removed.
  - `drift-check-paths.test.mjs` asserts the workflow lists `BUSINESS_RULES_SOURCE_GLOB`.
- CLI, Mocha via `pnpm --dir packages/cli test` (scoped:
  `cd packages/cli && OCLIF_TEST_ROOT="$(pwd)" npx mocha --forbid-only <file>`):
  - `test/generator/handlers/add-package.test.ts`, injected runners: `businessRules` runs after
    `front`, does not run when `back` throws, receives the flags.
  - `test/generator/handlers/package-business-rules.test.ts`, real filesystem and the committed
    sidecar, with `regenerate` injected as a spy: identity copies the three folders; an existing file
    is kept and reported without `--force` and overwritten with it; queue-manager copies nothing and
    still calls `regenerate`; `regenerate` receives the monorepo root.
  - `regenerateBusinessRulesIndex` against a tmp directory whose `package.json` defines a stub
    `br:generate` that writes a marker file: the marker appears in that directory. This is the test
    that would fail on a wrong working directory.
- `newMonorepo` keeps no unit test of its sequence (it has none today). Its order is covered by the
  manual end-to-end task and by `scaffold-build-check.yml`: right after `catalyst new` (before
  `catalyst add identity` regenerates the index and would mask a missing step) a step asserts that
  `blueprint/business-rules-index.json` exists with `totalRules` 0, that `docs/business-rules/INDEX.md`
  exists, and that `git ls-tree -r --name-only aurora/scaffold` lists neither file.

## Risks / Trade-offs

- [A project scaffolded before this change keeps the foreign index in `aurora/scaffold`; its first
  upgrade removes it] → the merge deletes the two files where the project never regenerated them, or
  reports a modify/delete conflict where it did. `pnpm br:generate` restores the project's own index.
  The only known project, `tradichem-pp-aurora`, is adapted by hand (out of scope).
- [A malformed rule file the developer wrote makes `catalyst add` fail after the halves installed] →
  intended: the failure points at the file. Re-running after the fix converges, because the copies
  skip existing files and the installers are idempotent.
- [`br:generate` runs on every `catalyst add`, also for packages without rules] → one `tsx` start;
  accepted for a step with no branches.
- [The sidecar of `o-auth` includes `authorization-code.md`, an aggregate of the `o-auth` bounded
  context] → correct by the directory rule: it ships with identity, not with the `authorization-code`
  package, whose bounded context has no `blueprint/` rules.
