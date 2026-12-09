## Context

See `proposal.md` for the motivation. This section records the measured state the design builds on.

- **Where the suffix lives.** It is one constant, `SCHEMA_DEFINITION_EXTENSION = '.aurora.yaml'`
  (`packages/cli/src/generator/domain/config.ts:17`). Its users:
  - `schema-loader.ts:37,67,636`: load, save and the cross-schema load;
  - `cross-bc-relations-discovery.ts:60-61`: `endsWith` + `slice` to derive the module name;
  - `code-writer.ts:716-723`: `yamlFile.replace(EXT, '.e2e-spec.ts')`.
  The sheets feature repeats the literal instead (`sheets/sync/sheet-to-yaml.ts:100,130,352`,
  `sheets/sync/yaml-to-sheet.ts:84`, `commands/sheets/diff.ts:131`).
- **The suffix in generated output.** The `.eta` templates emit the old suffix in two line shapes:
  - `@source blueprint/<bc>/<module>.aurora.yaml`, in 101 templates. Most use `*` as the comment
    prefix; the GraphQL SDL template uses `#`.
  - the field-schema doc line ` * Field schema for <Agg>, derived from blueprint/<bc>/<module>.aurora.yaml.`
  Measured with `git grep -P` over tracked files:

  | Area | `@source` (`*` prefix) | `derived from` |
  | --- | --- | --- |
  | `backend/` | 4,056 (plus 104 with the `#` prefix) | 104 |
  | `frontend/` | 984 | — |
  | Package mirrors | 4,772 | 100 |
  | CLI test goldens and fixtures | 279 | 6 |

  No archived change, `.backlog/` or `docs/` file contains either shape. One hand-written file uses a
  variant with a line range: `production-order-position.derive.ts:6`
  (`@source blueprint/production-planning/production-order-position.aurora.yaml:82-108`).
- **Lock files.** `blueprint/<bc>/.locks/<scope>/<module>.lock.json` holds
  `{ files: [{ integrity: "sha1:<hex>", path }], version }`. `path` is relative to the project root.
  The integrity is the SHA-1 of the whole file as UTF-8 (`engine/lock-file.ts` `sha1`), header
  included. `file-writer.ts:140-142` overwrites a file silently when its lock matches, and writes an
  `.origin` when it does not.
- **`catalyst upgrade` today** (`upgrade.handler.ts` `upgradeProject`):
  1. reads the lockfile and refuses without one;
  2. refuses on an unshipped package;
  3. `renderAndMergeProject` renders into a temporary directory;
  4. `commitScaffold` checks that `aurora/scaffold` exists, which happens after rendering;
  5. `mergeScaffold`, then the post-merge steps.
  There is no migration mechanism and no dirty-tree check: a dirty tree fails only when
  `git merge` refuses.
- **The monorepo.** It has no `aurora/scaffold` branch, local or remote, so `catalyst upgrade` cannot
  run there. The spec requirement "names a missing scaffold branch" makes it refuse.
- **Packages.** They never ship module YAML or `.locks`. Package-shipped generated files reach an
  installed project only through the vendor merge.
- **Editors.** The live SchemaStore catalog associates the Aurora JSON Schema with
  `fileMatch: ["*.aurora.yaml", "*.aurora.yml"]`, and nothing else does: there is no `yaml.schemas`
  setting and no `yaml-language-server` line in any module file.

## Goals / Non-Goals

**Goals:**

- One rename, applied the same way in installed projects (through `catalyst upgrade`) and in this
  monorepo (through the same function), with no `.origin` noise and no false "unchanged".
- Keep `pnpm cli:test` green at every implementation step.

**Non-Goals:**

- A general, versioned migration framework for `catalyst upgrade`. This migration is idempotent and
  ungated. A second migration, if one is ever needed, decides then whether to extract a mechanism
  (YAGNI).
- Changing the SchemaStore catalog. That is an external follow-up (D10).
- Rewriting developer-owned prose in installed projects.

## Decisions

### D1. The CLI reads one name, held in one constant

- `SCHEMA_DEFINITION_EXTENSION` becomes `'.module.yaml'`.
- The sheets feature imports it instead of repeating the literal, at five sites.
- No fallback reads the old name. A stale project fails visibly; `catalyst upgrade` is the fix
  (golden rule 2).
- `loadSchema`'s "not found" error names the expected path. When `<module>.aurora.yaml` exists in
  its place, the error also names that file and `catalyst upgrade`. Fixing the message where the
  failure is born is not a fallback: the old file is checked for existence only, and never parsed.

**Alternative rejected:** reading both names for one release. It hides a stale project behind a
working run, and the old name would never die.

### D2. The migration is a pure-ish domain module called from `upgradeProject`

New file `packages/cli/src/generator/domain/module-file-migration.ts`. It sits beside
`project-lockfile-io.ts`, follows the domain folder's established pattern, and is not a new kind of
artifact. It exports:

- `migrateModuleFiles({ projectDir, git }): ModuleFileMigrationResult`, which returns
  `{ renamed: string[]; rewritten: string[]; locksUpdated: string[] }`;
- two exported pure helpers that unit tests cover directly:
  - `rewriteModuleSourceLines(content): string`, which applies the two anchored line regexes;
  - `nextLockIntegrity(stored, before, after): string`, which returns the new hash only when
    `stored === sha1(before)`.

`git` is an injectable runner, the same pattern as `deploy/domain/trigger.ts` `GitRunner` and
`sops.ts` `runner`. Tests run it against real temporary git repositories built inside the test
(`fs.mkdtempSync` + `git init`). There are no committed fixture files: a committed fixture that
contained `.aurora.yaml` would itself be rewritten by the monorepo's own migration run. For the same
reason, the test sources build their sample lines as quoted strings joined with `\n`, never as a
multi-line template literal. No line of a test file can then match the anchored shapes, and the
monorepo run never alters the tests that verify it.

The steps, in order:

1. **Collision check.** List `blueprint/*/*.aurora.yaml` (exactly one level under each bounded-context
   folder, matching what the CLI reads). If any `<module>.module.yaml` already exists beside one,
   throw before changing anything, naming both paths.
2. **Rename.** `git mv blueprint/<bc>/<module>.aurora.yaml blueprint/<bc>/<module>.module.yaml` for each
   file, so history follows the rename.
3. **Rewrite.** Find candidates with `git grep -l -P` over tracked files, then rewrite each with
   `rewriteModuleSourceLines`. The regexes are anchored on the exact shapes the templates emit:
   - `^(\s*[*#]\s*@source blueprint/[a-z0-9-]+/[a-z0-9-]+)\.aurora\.yaml(\s*)$`
   - `^(\s*\* Field schema for \w+, derived from blueprint/[a-z0-9-]+/[a-z0-9-]+)\.aurora\.yaml\.$`

   Only the suffix changes. A developer comment never matches, including the line-range variant
   (`...aurora.yaml:82-108`), which ends after the suffix.
4. **Locks.** For each `blueprint/*/.locks/*/*.lock.json`:
   - for each entry whose `path` was rewritten, set `integrity` to
     `nextLockIntegrity(stored, before, after)`;
   - write the lock back only when an entry changed, with the same `JSON.stringify(…, null, 2)`
     shape `saveLockFiles` uses, so only integrity strings differ.

   The same path can appear in several module locks; each lock follows the rule independently.
5. **Stage.** `git add` the rewritten files and the changed lock files. Untracked files are never
   staged.

It does nothing (empty result) when it finds nothing. There is no version gate, so a rerun picks up
files that arrived later through a merge. Rewrite candidates are not limited to the files of modules
renamed in the same run. A branch can bring generated files with old headers for a module whose YAML
is already renamed, and the rerun must catch those too.

### D3. Where the migration sits in `upgradeProject`, and the commit

`upgradeProject` gains a preflight that runs before any write, in this order:

1. The lockfile exists. This check already exists.
2. No locked package is unshipped. This check already exists.
3. `aurora/scaffold` exists. This check moves out of `commitScaffold`, so a refusal still "changes
   nothing" (MODIFIED requirement in `specs/cli-scaffold-upgrade`). `commitScaffold` keeps its own
   check: `catalyst add` also calls it.
4. The working tree is clean. The check is
   `git status --porcelain --untracked-files=no`; untracked files are neither touched by the
   migration nor staged by it, so they do not count. The error message:

   ```
   The working tree has uncommitted changes:
     <path>
     ...
   Commit or stash them, then run "catalyst upgrade" again. Nothing was changed.
   ```

Then `migrateModuleFiles`. When its result is not empty, `commitModuleFileMigration` runs
`git commit -m "chore(catalyst): rename module definition files to <module>.module.yaml"`. It runs
the project's own git hooks: a failing hook stops the command visibly, with the changes staged, and
nothing bypasses it (golden rule 2). Only then does `renderAndMergeProject` run.

The commit must come first because the scaffold merge also changes `@source` in package-shipped
generated files, and `git merge` refuses to run over uncommitted local changes to those files. When
both sides make the identical line change, the merge is clean.

The command description in `commands/upgrade/index.ts` gains the preflight and the migration as
steps. `docs/upgrade.md` regenerates from it at prepack.

**Alternative rejected:** performing the dirty check only when the migration has work. Upgrade
would then behave differently depending on the project's history, and the merge would refuse a
dirty tree anyway, with a less helpful message.

### D4. The monorepo runs the migration function directly

`catalyst upgrade` cannot run in the monorepo: there is no `aurora/scaffold`, and merging the
package mirrors back into their own source would be meaningless. After `pnpm cli:build`, a one-off
command runs the built function, which stages its changes (D2 step 5):

```bash
node --input-type=module -e "import { migrateModuleFiles, defaultGitRunner } from './packages/cli/dist/generator/domain/module-file-migration.js'; console.log(JSON.stringify(migrateModuleFiles({ projectDir: process.cwd(), git: defaultGitRunner }), null, 2))"
```

The first run in this change is committed together with the code flip (D11 step 4). A later rerun
on another branch is committed alone, with the migration's message
`chore(catalyst): rename module definition files to <module>.module.yaml`.

No committed script and no hidden CLI flag: a new artifact for a one-shot would outlive its purpose.
The same two lines migrate a branch that merged after this change (Risks), and the archive memo
records them.

In the monorepo the run also rewrites the package mirrors and the CLI goldens, because they are
tracked files carrying the same shapes:

- The mirrors are regenerated by the packager right after, so the run's effect on them is
  irrelevant. `cli-template-drift-check.yml` proves the result.
- The goldens are byte captures of generator output, with no regeneration command. Rewriting their
  two template-emitted lines is exactly the change the new templates produce, and the baseline tests
  then prove the equality.

### D5. Test fixtures are renamed by a plain `git mv` loop

The 84 `*.aurora.yaml` fixtures live under `packages/cli/test/codegen/{backend,frontend}/__fixtures__/blueprint/<bc>/`.
They are not at a project root, so the migration (D2 step 1) does not see them. One loop renames
them:

```bash
git ls-files 'packages/cli/test/**/*.aurora.yaml' | while read f; do git mv "$f" "${f%.aurora.yaml}.module.yaml"; done
```

The 36 test files that name a fixture or the suffix are edited in the same step (101 hits).

### D6. The `.eta` templates are edited by hand

These are 100 `@source` lines and 1 `derived from` line under `packages/cli/src/templates/codegen/`.
It is a literal `aurora.yaml` → `module.yaml` replacement inside those lines. No
whitespace-control tag changes, so the output keeps its blank-line shape (eta-templating skill:
clean output). The package mirrors (`templates/{backend,frontend,monorepo}`) are never hand-edited:
`node scripts/packager/publish.mjs` regenerates them.

### D7. The harness scripts hold the suffix in one named constant each

The three files are `scripts/manual/dossier.ts`, `scripts/business-rules/document.ts` and
`.claude/hooks/architecture-checkpoint.ts`. Each declares `const MODULE_FILE_SUFFIX = '.module.yaml'`
once and uses it at every former literal site. For example, `listYamlAggregates` drops its regex
for `endsWith` + `slice`.

**Why not one shared constant:**

- These scripts run with `tsx` from the root workspace. `packages/cli` is deliberately not a
  workspace member, and importing its `src/` would couple the harness to the CLI's internals and
  build.
- `scripts/_catalog-runtime/` is the only shared home they already import, and its README forbids
  unrelated utilities.
- A new shared module for one string would be a new artifact with no incident behind it.

The final verification search (D11) catches any drift between the four copies (the CLI constant
plus three).

### D8. The routing rule file is renamed with its glob

`.claude/rules/route-aurora-yaml.md` becomes `route-module-yaml.md`, and its frontmatter glob
becomes `blueprint/**/*.module.yaml`. The glob is load-bearing: with the old glob, the rule would never
fire again. The file name follows the convention of the other routing rules (`route-<what>.md`),
which name the thing touched, and an `aurora-yaml` name would now point at the root config. The
rules list in the CLAUDE.md footer index and the monorepo mirror follow, the mirror through the
packager.

### D9. Mechanical substitution, and what stays

`.aurora.yaml` → `.module.yaml` by substitution in:

- `.claude/` (skills, rules, hooks and their tests, agents, commands, `REGISTRY.md`);
- `scripts/`;
- the root and `packages/cli` `CLAUDE.md`, READMEs, `docs/`;
- `openspec/specs/` (prose);
- `blueprint/**` docs:
  - business-rule `### Implementa` paths, which keep `scripts/business-rules/audit.ts:200-211`
    green;
  - `CONTEXT.md`;
  - `blueprint/harness-rules/protocol-flows.md`. This is a broken-path edit to HR-FLOWS-001's text. The
    rule's meaning is unchanged, which the harness format allows without derogation.
- comments and error strings in `backend/`, `frontend/` and `packages/cli/src`;
- the four active OpenSpec changes.

Then `pnpm br:generate` regenerates `blueprint/business-rules-index.json`, and `pnpm hr:generate` runs
if a harness rule file changed.

Editing a SKILL.md triggers the `catalyst-update-skill-registry` skill. Because the old suffix
appears in skill descriptions (`catalyst-schema`, `catalyst-cli`), the registry text changes.

Stays as is:

- **Out of scope (history):** `openspec/changes/archive/`, `.backlog/`, past `CHANGELOG.md`
  entries, and applied Drizzle migration SQL under `backend/src/database/migrations/`. Editing an
  applied migration changes its file for no runtime effect and rewrites history.
- **Present on purpose:** the migration module and its tests (they must name the old suffix), the
  `loadSchema` hint (D1), the new `CHANGELOG.md` entry, this change's own artifacts, and the
  SchemaStore catalog snippet (D10).

`.claude/skills/catalyst-cli/references/schema-versioning.md` changes only where it describes this
repository's files. Its catalog JSON snippet documents the external SchemaStore catalog, so it stays
as is, and the D10 follow-up owns it.

Substitution in a lock-listed file could, in principle, create `.origin` noise: if the lock matched
the file before the edit, the next regeneration would see a modified file. Measured: 47 files in
`backend/` and `frontend/` mention the old suffix outside the two template shapes. Twelve of them
are listed in a module lock, and all twelve already mismatch their lock: they were hand-edited
before. So the substitution changes no lock state, and no lock update is needed. The implementer
re-measures this before substituting, and applies `nextLockIntegrity` to any file that matches by
then.

### D10. Editor schema association is an external follow-up

The Aurora entry of the SchemaStore catalog gains a path-qualified glob such as
`**/blueprint/*/*.module.yaml` and keeps `*.aurora.yaml` while unmigrated projects exist. The change is
made from the separate `aurora-json-schema` repository, whose entry point is
`scripts/publish-to-schemastore.js`.

It is not implemented here. Until SchemaStore merges it, editors do not validate or autocomplete
module files. This is an accepted, visible gap. No `.vscode/settings.json` mapping is added: it would
serve only VS Code with the YAML extension, and it would edit a developer-owned settings file. A
task records the follow-up with its entry point.

### D11. Implementation order and test strategy

The test runner is `pnpm cli:test`, scoped during development with
`pnpm --dir packages/cli exec mocha --forbid-only "<file>"`. Harness scripts are tested with their
own runner, `node --test` via `tsx`, which `pnpm test:*` scripts expose. TDD applies to all
hand-written logic: the failing test comes first. Each step leaves the suite green:

1. Migration module with unit tests (TDD). It is additive and called by nothing yet.
2. `upgradeProject` preflight, migration call and commit (TDD in `upgrade-project.test.ts` /
   `upgrade.handler.test.ts` over temporary git repositories).
3. The read-path flip:
   - rename the fixtures (D5) and update the test expectations to the new name, which turns the
     suite red;
   - change the constant, the sheets imports, the `.eta` templates, the `loadSchema` hint and the
     handler error strings.
   The suite is not run until step 4 has rewritten the goldens.
4. `pnpm cli:build`, then the monorepo migration run (D4). It renames the 116 module files and
   rewrites the generated files, the goldens and the locks. Then `pnpm cli:test` must be green.
   Steps 3 and 4 land in ONE commit, `feat(cli)!: read module definitions only from
   <module>.module.yaml`. Split, the code flip would be a commit with red goldens.
5. Packager regeneration, then `pnpm test:packager` and the drift check locally.
6. The harness scripts (D7, failing test first where a test exists), the rule rename (D8), the
   mechanical substitution (D9), `br:generate`, the registry sync, and the CHANGELOG entry.
7. Final verification search. It is expected to return only the D9 "present on purpose" paths:

   ```bash
   rg --hidden -l '\.aurora\.yaml' -g '!.git' -g '!node_modules' -g '!openspec/changes/archive/**' \
     -g '!.backlog/**' -g '!backend/src/database/migrations/**/*.sql'
   ```

   Plus `fd -H -g '*.aurora.yaml' -E node_modules`, which must return nothing.

## Risks / Trade-offs

- **[Parallel branches and dispatched worktrees still create `*.aurora.yaml` after this merges]** →
  The migration is idempotent and ungated. After merging `main`, such a branch reruns the D4
  one-liner; the rerun renames the new YAML, rewrites old headers (rewrite is not limited to renamed
  modules) and fixes their locks. A branch that skips it fails visibly at its next
  `catalyst generate` with the D1 message. The archive memo names the one-liner.
- **[A merge brings an old-named YAML and a renamed one for the same module]** → the collision check
  stops the migration before any write and names both files. The developer keeps one.
- **[The project's git hooks reject the migration commit]** → the command stops visibly with the
  changes staged. The developer commits by hand and reruns `catalyst upgrade`, which finds nothing to
  migrate.
- **[A developer modified a generated file]** → its header is rewritten but its lock hash is kept, so
  the next regeneration still reports it as modified (`.origin`). That is the intended signal, not
  noise.
- **[Editors lose schema validation until the SchemaStore follow-up merges]** → accepted (D10). The
  CLI validates on load regardless.
- **[CHANGELOG / breaking change]** → a `### Changed` **BREAKING** entry under `[Unreleased]` names
  `catalyst upgrade` as the migration path.
- **[A large diff hides a mistake]** → the diff splits into separate commits:
  - the migration module;
  - the upgrade wiring;
  - the read-path flip together with the monorepo migration run;
  - the mirrors;
  - the substitution.

  The final search, the drift check and the baseline goldens each verify one part mechanically.

## Migration Plan

- **Installed projects:** run `catalyst upgrade` with this CLI version on a clean tree. It commits
  the rename, then merges the scaffold as usual. To roll back:
  `git reset --hard ORIG_HEAD` (the merge), then `git reset --hard HEAD~1` (the migration commit).
  The older CLI then reads the old names again.
- **This monorepo:** D11 steps 1–7, each in its own green commit on `task/T-380`, with steps 3 and
  4 sharing one commit.
- **Other branches and worktrees after the merge:** merge `main`, rerun the D4 command, and commit
  with the migration message.
