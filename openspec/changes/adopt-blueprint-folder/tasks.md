# Tasks

The legacy folder name is never written in this file; tasks call it "the legacy name" (see the
T-426 history). The design decisions cited as D1–D9 are in `design.md`.

## 0. Preconditions

- [x] 0.1 Confirm the cut to the new aurorajs-ai repository (T-351 windows) is done, and list the open
  PRs and worktrees of catalyst; verify by recording in the T-426 task which ones will be merged or
  closed before step 5.4 and which will be re-run through the script afterwards.
- [x] 0.2 Write the throwaway migration script (D5) in the session scratch directory, never inside a
  repository; port `nextLockIntegrity` and the lock walk from
  `packages/cli/src/generator/domain/module-file-migration.ts` (read it before task 1.6 deletes it).
  Verify on a throwaway copy of iag7 (`git clone --local` into the scratch directory): a second run
  changes nothing, and the lock report lists the hand-modified generated files as untouched.

## 1. CLI: one constant, the missing-folder error, the migration removed (test-first)

TDD IS ACTIVE for this group: `superpowers:test-driven-development`, red → green → refactor. Runner:
`pnpm cli:test` from the worktree root, after `pnpm --dir packages/cli install`; scope it with
mocha's `--grep` while iterating.

- [x] 1.1 Move the CLI test fixtures first: run the script scoped to `packages/cli/test` (fixture
  folders renamed to `blueprint/`, goldens and fixture headers rewritten); verify `rg -i` for the
  legacy name under `packages/cli/test` returns zero.
- [x] 1.2 Write the failing tests: `BLUEPRINT_FOLDER` equals `blueprint`; the missing-folder check
  fails with an error that names `blueprint/` and nothing else, also when a folder with another name
  holds module definitions (spec `module-generation-cli`, "A missing blueprint folder fails plainly",
  "The error never names another folder"); `loadSchema`, the lock load/save, the manifest loader,
  cross-BC discovery and the sheets context resolve under `blueprint/`; `SKIP_DIRECTORIES` holds the
  constant; `loadSchema` of a missing `.module.yaml` next to an `.aurora.yaml` names only the expected
  path ("An old-named file fails visibly"). Verify each new test fails for the expected reason.
- [x] 1.3 Add `BLUEPRINT_FOLDER` to `generator/domain/config.ts` (D1) and replace every runtime
  literal of the legacy name in `packages/cli/src` outside `templates/` with it, renaming the
  identifiers that carry the legacy word to the `blueprint` stem; compose the manifests folder as
  `join(BLUEPRINT_FOLDER, PACKAGE_MANIFESTS_FOLDER)`. Verify the 1.2 path tests pass.
- [x] 1.4 Add the missing-folder check beside `loadSchema` and call it first in `run()` of
  `commands/generate/index.ts`, before the ownership load (D2). Verify the 1.2 error tests pass.
- [x] 1.5 Make every `@source` emitter use the constant: the 110 lines of the `.eta` codegen templates
  via `it.config.BLUEPRINT_FOLDER`, and `utils/relations-file.ts`, `domain/backend-composition.ts`,
  `domain/composition-format.ts` by interpolation. Verify with a failing-then-passing codegen test
  that one back and one front template emit `@source blueprint/<bc>/...` (spec "Generated files name
  the blueprint source").
- [x] 1.6 Delete the module-file migration (D3): `module-file-migration.ts`, its test, its call in
  `upgrade.handler.ts`, the `.aurora.yaml` hint in `loadSchema`, step 2 and the migration-commit undo
  note of the `upgrade` help (`commands/upgrade/index.ts`). Verify `pnpm cli:test` passes, and the
  existing upgrade test that refuses without `aurora/scaffold` still covers "A refused upgrade does
  not migrate module files" with a `blueprint/` fixture.
- [x] 1.7 Update the CLI's own docs for this group's work: the `packages/cli/CLAUDE.md` undo sentence
  about the migration commit, a BREAKING entry under `[Unreleased]` in `packages/cli/CHANGELOG.md`
  (folder renamed, no fallback, migration removed, major bump), and `docs/upgrade.md` regenerated
  with `oclif readme` (never edited by hand). Verify `rg -i` for the legacy name and for
  `module-file migration` returns zero under `packages/cli` outside `src/templates/{backend,frontend,monorepo}`.

## 2. Repository-wide rewrite (`.backlog/` excluded)

- [x] 2.1 Run the script over the whole worktree except `.backlog/` (D5, D6 step 2): the folder moved
  with `git mv` to `blueprint/`, file and directory names containing the legacy word renamed, contents
  rewritten, locks recomputed under the hash rule. Verify `git status` shows the folder as renames
  (not delete + add) and the script's report lists the untouched lock entries.
- [x] 2.2 Review every capitalised-word replacement the script printed and turn the sentences whose
  subject is the tool into "the Catalyst CLI"; verify by reading the printed list against the diff.
- [x] 2.3 Verify the tooling consumers read the new folder by running them, not by reading them:
  `.husky/pre-commit` on a staged rule file, the `.claude/hooks/**` test suites and the
  `br-hr-regression-baseline.txt` golden, the `scripts/**` test suites, and the path filters of
  `business-rules-check.yml`, `scaffold-build-check.yml` and `cli-template-drift-check.yml` matching
  a `blueprint/` path (`docs/_catalog-schema-base.json` path-prefix regex included).

## 3. Regenerate derived files and prove nothing drifted

- [x] 3.1 `pnpm cli:build`, then run the packager over the scaffold mirror
  (`packages/cli/src/templates/{backend,frontend,monorepo}`); verify zero diff — any diff is a script
  bug, fixed in the script and re-run, never in the mirror by hand (HR-ARTIFACTS-001).
- [x] 3.2 `pnpm br:generate && pnpm br:validate` and `pnpm hr:generate && pnpm hr:validate`; verify
  exit 0 and that the indexes only changed their `filePath` values.
- [x] 3.3 Regenerate the skill registry with `.claude/skills/catalyst-update-skill-registry/SKILL.md`;
  verify its diff is path text only.
- [x] 3.4 Regenerate one back and one front module of a project-owned bounded context with the built
  CLI; verify `git status` shows no change and no `.origin` file, and the headers read
  `@source blueprint/...` (AC #2).
  Evidence accepted by the owner on 2026-11-24: no project-owned bounded context was in sync before
  this change (`lacrem/shipment` already produced 8 `.origin` files from stale lock entries). The
  predicate that `generate` uses (stored hash equals file hash) was compared before and after the
  rename over the 5160 `.locks` entries, and no entry changed state. The regenerated header reads
  `@source blueprint/lacrem/shipment.module.yaml`.
- [x] 3.5 Full checks: `pnpm cli:test`, Prettier and the barrels lint on the diff, and
  `rg -i` for the legacy name over contents and file names (`rg --files --hidden`) of the whole tree
  except `.backlog/`; verify zero matches.

## 4. Verification gates (fresh context, not the implementer)

- [x] 4.1 SPEC CONFORMITY: a read-only verifier walks every requirement and scenario of
  `specs/module-generation-cli/spec.md` and `specs/cli-scaffold-upgrade/spec.md` and classifies each
  as implemented, partial or missing with file:line and the covering test; any partial or missing
  item returns to group 1 before 4.2.
- [x] 4.2 FINAL verification: `judgment-day` (two blind judges, orchestrator-verified findings, fix,
  one scoped re-judge) plus `/code-review high` (the diff touches `packages/`), both over the
  hand-written CLI diff and a sample of the mechanical rewrite; verify every confirmed finding is
  fixed.

## 5. `.backlog/` and merge (D7)

- [x] 5.1 Once the PR is approved, merge `origin/main` into the branch and repeat 2.1 and 3.5 for
  whatever `main` brought; verify zero matches again outside `.backlog/`.
- [x] 5.2 Run the script over `.backlog/` only; rename T-426 with the Backlog CLI to «Renombrar la
  carpeta de declaraciones a blueprint/» (the tool renames the file) and rewrite its description
  without the legacy name, in Spanish; verify `rg -i` over contents and names of the whole tree
  returns zero (AC #4).
- [x] 5.3 Tick T-426's acceptance criteria #1, #2 and #4 with their evidence (test names, the 3.4
  output, the 5.2 `rg` output); verify no unticked criterion of this repository remains.
- [ ] 5.4 Commit, push and merge without delay; if `main` moved, repeat 5.1–5.2 first. After the
  merge, pull the main checkout and restart `pnpm dev`; verify the hooks run on the next prompt.

## 6. Release and the other repositories (D9)

- [x] 6.1 `pnpm release:cli` with a major bump (4.1.1 → 5.0.0); verify the tag
  `catalyst-cli-v5.0.0`, the npm version, and the `5.0.0` tag on the `business-partner-portal`
  solution repository whose tree names `blueprint/`.
- [x] 6.2 `aurorajs-ai/schema`: branch, set `catalog.json` `fileMatch` to exactly
  `["**/blueprint/*/*.module.yaml"]`, `npx prettier --write catalog.json`, `npm test`, PR; verify the
  diff touches only that array (AC #5).
- [x] 6.3 After the schema PR merges: prepare the upstream
  `SchemaStore/schemastore` pull request with the same `fileMatch`; verify the owner opened it.
- [x] 6.4 iag7: branch, run the script, commit, install CLI 5.0.0, regenerate one back and one front
  module (no diff, no `.origin`), then `catalyst upgrade` and verify the merge needs no manual
  resolution, `rg -i` for the legacy name returns zero after it, and no `.origin` appears (D8). If the
  merge conflicts on renamed paths, apply the D8 fallback (rewrite commit on `aurora/scaffold`) and
  record it. Push `aurora/scaffold` with the branch; open the PR. Tick AC #3 for iag7 with this
  evidence.
- [x] 6.5 tradichem: branch, run the script, commit, install CLI 5.0.0, regenerate one module (no
  diff, no `.origin`); if the CLI refuses because of the `production-planning` lock entry, stop there,
  report it to the owner and keep the script's own evidence (zero `rg`, lock report). Open the PR.
  Tick AC #3 for tradichem.

## Workflow follow-up

- Archive the change after both catalyst gates pass and the PR is merged.
- AC #6: review processes with `/processes:check` and rules with `/business-rules:check` — expected
  "sin cambios" (no behavior change, only paths); record the result in T-426.
- AC #7: document the archived change with `catalyst-docs-from-spec` in the docs repository (es+en,
  `upgrade.md` regenerated with `oclif readme` from the 5.0.0 command), own PR; record the PR number in
  T-426.
