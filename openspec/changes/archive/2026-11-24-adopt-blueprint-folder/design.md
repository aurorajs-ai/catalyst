# Design

## Context

See `proposal.md` for the motivation. This document calls the folder's previous name "the legacy
name" and never writes it: the change's own artifacts must pass the final case-insensitive search
for it.

State measured on 2026-11-24 in this worktree:

- The CLI has no constant for the folder. About 80 runtime literals in `packages/cli/src` (outside
  `templates/`) join it into paths: `schema-loader.ts`, `cross-bc-relations-discovery.ts`,
  `package-manifest-loader.ts`, `package-json-composition.ts`, `bounded-context-ownership.ts`,
  `engine/lock-file.ts` (locks at `<folder>/<bc>/.locks/<scope>/<module>.lock.json`),
  `code-writer/code-writer.ts`, `handlers/front.handler.ts`, `handlers/render-project.ts`,
  `commands/sheets/{pull,push,diff}.ts`, `sheets/sync/*`, and `SKIP_DIRECTORIES` in `config.ts`.
  `utils/relations-file.ts`, `domain/backend-composition.ts` and `domain/composition-format.ts` emit
  `@source` headers from TypeScript; 110 lines of the `.eta` codegen templates emit them too.
- `template-engine.ts` passes `import * as config from '../domain/config.js'` to every template as
  `it.config`; templates already read `it.config.APP_CONTAINER`, `it.config.API_CONTAINER`, … from it.
- Identifiers carrying the legacy word: `<legacy>Root` (35), `<legacy>Dir` (27), `<legacy>Path` (19),
  `make<Legacy>` (8), `<legacy>Roots` (6), `seed<Legacy>Fixtures` (2), `MONOREPO_<LEGACY>` (2). The
  capitalised product word appears 96 times, in shapes such as "<Legacy>-managed", "<Legacy>
  aggregate", "agregado <Legacy>", "what <Legacy> would emit".
- Lock entries store `integrity: "sha1:<sha1 of the raw file content>"` and a `path` relative to the
  project root; the lock CONTENT never names the folder. The `@source` header is part of the hashed
  content, so rewriting it without recomputing the lock makes every generated file look
  user-modified and the next `generate` writes an `.origin` beside each one.
- `generator/domain/module-file-migration.ts` (run by `catalyst upgrade` before the merge) already
  implements the lock rule for the earlier `.aurora.yaml` → `.module.yaml` rename:
  `nextLockIntegrity(stored, before, after)`. Catalyst, iag7 and tradichem hold zero `*.aurora.yaml`
  module files.
- Installed projects: iag7 (`cliVersion: 4.1.1`, ten packages, one framework solution
  `business-partner-portal` from `git@github.com:aurorajs-ai/business-partner-portal.git`) and
  tradichem (`cliVersion: 3.1.4`, locks `production-planning`, which no CLI manifest declares and the
  project has no package manifest folder for).
- `catalyst upgrade` merges `aurora/scaffold` into the checked-out branch; its tip, in an installed
  project, holds the scaffold-owned files under the legacy folder (package manifests, the sidecars of
  package-owned bounded contexts) and generated package files whose `@source` names the legacy folder.
- The main checkout's board commits `chore(backlog): sync board state` to `main` continuously.
- The public SchemaStore catalog (`SchemaStore/schemastore`, `src/api/json/catalog.json`) lists
  `"*.aurora.yaml", "*.aurora.yml"` and the legacy-folder glob; `aurorajs-ai/schema`'s
  `scripts/publish-to-schemastore.js` merges only versions and URLs upstream, never `fileMatch`.

## Goals / Non-Goals

**Goals:**

- One constant decides where the CLI reads and writes the declaration folder.
- After the change, `rg -i` for the legacy name over the contents and the file names of the catalyst
  tree returns zero matches.
- The first `catalyst generate` after the migration of a project writes no `.origin` for a file the
  developer never touched, and a file the developer did touch keeps showing as modified.

**Non-Goals:**

- Detecting, accepting or migrating the legacy folder from the CLI (owner decision: no backward
  compatibility, no `catalyst upgrade` migration).
- Rewriting git history in any repository.
- Fixing tradichem's `production-planning` lock entry (pre-existing; see Risks).
- Files outside the four repositories named in the proposal (for example personal memory files of
  the assistant).

## Decisions

### D1 — `BLUEPRINT_FOLDER = 'blueprint'` in `generator/domain/config.ts`

The constant sits next to `SCHEMA_DEFINITION_EXTENSION` and `SCAFFOLD_BRANCH`, the other
"where does the project keep things" constants. Every runtime join uses it
(`path.join(cwd, BLUEPRINT_FOLDER, boundedContextName, …)`), `SKIP_DIRECTORIES` lists it, and
`PACKAGE_MANIFESTS_FOLDER` stays where it is (`package-manifest.ts`), composed as
`join(BLUEPRINT_FOLDER, PACKAGE_MANIFESTS_FOLDER)`. Identifiers that carried the legacy word are
renamed to the `blueprint` stem (`blueprintRoot`, `blueprintDir`, `blueprintPath`, …).

The `.eta` templates write `@source <%= it.config.BLUEPRINT_FOLDER %>/…` and the three TypeScript
emitters interpolate the constant. This uses the existing `it.config` exposure, so the template
contract does not change and no Architectural Artifact Gate applies.

Alternatives: a literal `blueprint/` in the templates (rejected: two sources of truth for one name,
the drift the task exists to remove); a new `it.blueprintFolder` render variable (rejected: widens
the template contract for something `it.config` already carries).

### D2 — The missing-folder check runs first in `catalyst generate`

`run()` of `commands/generate/index.ts` checks `fs.existsSync(join(cwd, BLUEPRINT_FOLDER))` before the
ownership load (which already reads `blueprint/packages/`) and stops with
`this.error('blueprint/ folder not found in <cwd>')`. The check is a small exported function beside
`loadSchema` in `schema-loader.ts`, so it is unit-tested without spawning the command; the message is
built from the constant, so it can never name another folder. `cross-bc-relations-discovery.ts`
keeps its existing "no folder → no relations" branch; generate never reaches it without the folder.

### D3 — Delete the module-file migration

`module-file-migration.ts`, its test, its call in `upgrade.handler.ts`, step 2 and the undo note of
the `upgrade` help text, the `.aurora.yaml` hint in `loadSchema`, and the CLAUDE.md sentence about
the migration commit are removed. Reason: with zero `*.aurora.yaml` files in every known project the
code can never act again (YAGNI), and retargeting it to `blueprint/` would keep code whose only input
is a state no project can reach. The deltas record it: REMOVED requirement in
`cli-scaffold-upgrade`, MODIFIED requirement in `module-generation-cli`.

Its algorithm is still the reference for the throwaway script (D5): the implementer reads it from the
commit before the deletion (`git show <sha>:packages/cli/src/generator/domain/module-file-migration.ts`).

### D4 — Living specs: deltas for behavior, in-place text correction for paths

Twenty-nine living specs name the folder. Only two change behavior (`module-generation-cli`,
`cli-scaffold-upgrade`); they carry deltas (see `specs/`). The other mentions are paths inside
unchanged requirements — the same requirement with its location corrected — so the repository-wide
rewrite corrects them in place, like any other file. Writing MODIFIED deltas for them would copy ≈170
lines of whole requirement blocks into this change for no behavior and would double the rewrite at
archive. At archive the two deltas replace blocks that the rewrite already moved to `blueprint/`, so
the result is consistent.

### D5 — The throwaway migration script

It lives in the session scratch directory, is never committed to any repository, and takes the
project root as its argument. Every read runs before the first write; it is idempotent (a second run
changes nothing), so it can be re-run after each merge of `main`. Phases, in order:

1. **Collect.** Every tracked text file whose content matches the legacy word (case-insensitive),
   and every tracked path with a segment that contains it. Binary files are skipped by content.
   Before rewriting, record `before` = the raw content of every file that a lock lists.
2. **Rename paths.** `git mv` each matching path: the folder itself → `blueprint/`, fixture folders,
   `packages/cli/src/templates/monorepo/<legacy>/` → `.../blueprint/`, and file names containing the
   word (for example the T-426 task file — see D7).
3. **Rewrite contents**, one ordered table, most specific first: the path segment
   (`<legacy>/` → `blueprint/`, also inside regexes, globs and escaped forms such as `^<legacy>/`
   and `'<legacy>'`); the identifier stems listed in Context (`<legacy>Root` → `blueprintRoot`,
   `MONOREPO_<LEGACY>` → `MONOREPO_BLUEPRINT`, …); the bare lowercase word → `blueprint`; the
   capitalised product word → `Catalyst`, which reads correctly in every measured shape
   ("Catalyst-managed", "agregado Catalyst"). The script prints each capitalised replacement with
   its line so a review pass can turn a sentence whose subject is the tool into "the Catalyst CLI".
4. **Locks.** For each `blueprint/<bc>/.locks/<scope>/<module>.lock.json`, for each entry whose
   file was rewritten: when `integrity === "sha1:" + sha1(before)`, store `"sha1:" + sha1(after)`;
   otherwise keep it. Entries are matched by their post-rename `path`. The lock is written back with
   the file's existing formatting (indentation and trailing newline preserved).
5. **Report.** Counts per phase and the lock entries left untouched because they did not match — the
   files the developer had modified, which must keep showing as modified.

### D6 — Order of work in catalyst (one branch, one PR)

1. **CLI, test-first** (D1–D3). Runner: `pnpm cli:test` from the worktree root after
   `pnpm --dir packages/cli install`; scoped with mocha's `--grep` or the file under test while
   iterating. Red first: the missing-folder error, the constant-driven paths (schema, locks,
   manifests, sheets), `SKIP_DIRECTORIES`, the `@source` header of one back and one front template.
   The test fixtures move with this step (the script, run scoped to `packages/cli/test`, renames
   fixture folders and rewrites goldens), because the new tests read `blueprint/` fixtures.
2. **Repository-wide rewrite** with the script over the whole tree, `.backlog/` excluded.
3. **Regenerate derived files and prove nothing drifted**: `pnpm cli:build`; the packager
   (`scripts/packager/`) over the scaffold mirror (expected: zero diff, because the script rewrote
   both sides identically — any diff is a script bug); `pnpm br:generate`, `pnpm hr:generate`, the
   skill registry; one `catalyst generate` of a back and a front module of a project-owned bounded
   context (expected: no diff, no `.origin`).
4. **Checks**: `pnpm cli:test`, the hooks' tests and golden (`br-hr-regression-baseline.txt`),
   `pnpm br:validate`, `pnpm hr:validate`, the scripts' tests, the `rg -i` zero check over
   everything except `.backlog/`.
5. **`.backlog/` last** (D7).

### D7 — `.backlog/` is rewritten in the last commit, right before the merge

A 231-file rewrite committed early would conflict with every `chore(backlog): sync board state`
commit that lands on `main` while the PR is open. So: once the PR is approved, merge `origin/main`
into the branch, run the script over `.backlog/` only, rename T-426 to «Renombrar la carpeta de
declaraciones a blueprint/» with the Backlog CLI (so the file name follows the tool's own slug) and
rewrite its description without the legacy name, commit, push, and merge at once. If `main` moved in
between, repeat (the script is idempotent). Alternative rejected: rewriting `.backlog/` directly on
`main` from the main checkout — it breaks the rule that every tracked change goes through a worktree
and a PR.

### D8 — First `catalyst upgrade` after a project's migration: rely on git's rename detection

The `aurora/scaffold` tip is not rewritten. In the three-way merge of the first upgrade, the base
(old tip) has `<legacy>/x`, the project has `git mv`'d it to `blueprint/x`, and the new rendering
also has `blueprint/x` and no `<legacy>/x`: both sides made the same rename, which git merges
without conflict. Generated package files do not move; both sides changed their `@source` line
identically, which also merges cleanly. A task VERIFIES this on iag7 before its PR.

Alternative: the script also commits the rewrite on top of `aurora/scaffold`. Rejected as the default:
the project branch must then merge that commit too, which is the same three-way merge one step
earlier plus a second branch to push. It is the fallback only if the iag7 verification shows
conflicts git cannot resolve.

### D9 — Cross-repository order

1. catalyst PR merged.
2. `pnpm release:cli` with a **major** bump (4.1.1 → 5.0.0, the change is breaking). The release
   republishes the framework solution `business-partner-portal` from the rewritten tree and tags it
   `5.0.0`, so iag7's `--from` source is fetched already renamed.
3. `aurorajs-ai/schema`: `catalog.json` `fileMatch` → exactly `["**/blueprint/*/*.module.yaml"]`.
   Anchored on purpose: the catalog is global, and a bare `*.module.yaml` would apply the Aurora
   schema to unrelated projects.
4. Docs repo: archive guidance (`catalyst-docs-from-spec`), es+en mirrored;
   `docs/reference/cli-commands/upgrade.md` is regenerated with `oclif readme` from the released
   command, never edited by hand.
5. iag7, then tradichem: each in its own branch and PR — run the script, commit, install CLI 5.0.0,
   `catalyst generate` a back and a front module (no diff, no `.origin`), and on iag7 the
   `catalyst upgrade` verification of D8, then push `aurora/scaffold` with the branch.

### Test strategy

Hand-written logic lives only in `packages/cli/src` (D1–D3): test-first with mocha via
`pnpm cli:test`. Template output is tested at the `.eta` level through the existing codegen tests,
never over regenerable output. The throwaway script is not committed and has no suite; its
correctness is proven by its effects: packager zero-diff, regeneration without `.origin`, iag7
upgrade, and the `rg` zero check.

## Risks / Trade-offs

- [The packager mirror and the script disagree on one file] → step 3 of D6 treats any packager diff
  as a script bug and fixes the script, never the mirror by hand.
- [A capitalised replacement reads badly] → the script lists every one; a review pass fixes the
  sentence before step 4.
- [A lock entry for a file the developer modified gets a fresh hash] → impossible by construction
  (phase 4 only updates matching hashes); the report lists the untouched entries for a spot check.
- [Open branches and worktrees conflict massively after the merge] → start after the aurorajs-ai
  repository cut (T-351, about 2026-12-04), merge or close open PRs first, and re-run the script on
  any branch that survives (it is idempotent).
- [The main checkout keeps running hooks and the dispatcher with the old paths until it pulls] →
  pull the main checkout and restart `pnpm dev` right after the merge.
- [Running `catalyst upgrade` 5.x on a project NOT migrated yet creates a parallel `blueprint/` tree
  through the merge] → the per-project order in D9 runs the script before installing the new CLI.
- [tradichem locks `production-planning`, which no manifest declares] → pre-existing, independent of
  this change: the CLI's ownership check may refuse `generate`/`upgrade` there once tradichem moves
  past 3.1.4. Its verification then stops at the script's own checks (zero `rg` matches, lock report)
  and the condition is reported to the owner, not fixed here.

## Migration Plan

Covered by D6 (catalyst) and D9 (other repositories). Rollback before the release: revert the catalyst
merge commit. After the release: a project that has not run the script stays on CLI 4.x; a project
that has run it reverts its migration commit and pins CLI 4.x.

## Open Questions

None. The owner decided on 2026-11-24 to open the upstream `SchemaStore/schemastore` pull request
by hand after the schema PR (task 6.3): the staging repo's publish script does not carry `fileMatch`,
and until the upstream PR merges, editors do not validate `blueprint/*/*.module.yaml`.
