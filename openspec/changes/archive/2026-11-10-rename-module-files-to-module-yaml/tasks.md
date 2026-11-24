## 1. Setup

- [x] 1.1 In the `task/T-380` worktree, run `pnpm --dir packages/cli install` and confirm `pnpm cli:test` is green on the untouched tree (the baseline every later step must keep).

## 2. Migration module (TDD, design D2)

- [x] 2.1 RED: in `packages/cli/test/generator/domain/module-file-migration.test.ts`, write failing unit tests for `rewriteModuleSourceLines`. Cases:
  - the `*`-prefixed `@source` line is rewritten;
  - the `#`-prefixed `@source` line is rewritten;
  - the field-schema `derived from` line is rewritten;
  - a hand-written comment naming the old file is untouched;
  - the `...aurora.yaml:82-108` variant is untouched;
  - every other line stays byte-identical.

  Build sample lines as quoted strings joined with `\n`, never as multi-line template literals. Verify they fail with `pnpm --dir packages/cli exec mocha --forbid-only "test/generator/domain/module-file-migration.test.ts"`.
- [x] 2.2 RED: add failing unit tests for `nextLockIntegrity`: the new hash is returned only when the stored integrity equals `sha1:` of the content before the rewrite; otherwise the stored value is returned unchanged. Verify they fail.
- [x] 2.3 RED: add failing tests for `migrateModuleFiles`, run against a temporary git repository built inside the test. Cases:
  - `git mv` rename of `blueprint/<bc>/<m>.aurora.yaml`, recorded as a rename;
  - header rewrite in a tracked generated file;
  - lock integrity updated for an unmodified file and kept for a modified one;
  - lock JSON written back in the `saveLockFiles` shape, with only integrity strings differing;
  - changes staged, untracked files not staged;
  - empty result and no change on an already-migrated tree;
  - a rerun catches a later-arriving YAML and old headers of an already-renamed module;
  - the collision of `<m>.aurora.yaml` with `<m>.module.yaml` throws, naming both paths, before any change.

  Verify they fail.
- [x] 2.4 GREEN: implement `packages/cli/src/generator/domain/module-file-migration.ts` (`migrateModuleFiles`, `rewriteModuleSourceLines`, `nextLockIntegrity`, `defaultGitRunner`, an injectable git runner, `sha1` reused from `engine/lock-file.ts`). Verify 2.1–2.3 pass with the scoped mocha command and that `pnpm cli:test` stays green.

## 3. `catalyst upgrade` preflight and migration commit (TDD, design D3)

- [x] 3.1 RED: in `packages/cli/test/generator/handlers/upgrade-project.test.ts`, add failing tests over temporary git repositories:
  - a modified tracked file stops the upgrade: non-zero exit, the error names the file and "commit or stash", no commit, no rename;
  - an untracked file does not stop it;
  - a missing `aurora/scaffold` branch refuses before the migration: an `account.aurora.yaml` stays unrenamed and no commit is created;
  - with an old-named module file, the branch gains exactly one commit `chore(catalyst): rename module definition files to <module>.module.yaml` holding only the migration's changes, before the scaffold merge commit;
  - an already-migrated project gains no migration commit.

  Verify they fail.
- [x] 3.2 GREEN: in `upgrade.handler.ts`, add the preflight in this order: lockfile, unshipped packages, `aurora/scaffold` exists (moved ahead of rendering; `commitScaffold` keeps its own check for `catalyst add`), then the clean tree via `git status --porcelain --untracked-files=no`. Then `migrateModuleFiles` and `commitModuleFileMigration` (a plain `git commit` that runs the project's hooks), before `renderAndMergeProject`. Verify 3.1 passes and `pnpm cli:test` stays green.
- [x] 3.3 Update the description of `packages/cli/src/commands/upgrade/index.ts` with the preflight and the migration steps (`docs/upgrade.md` regenerates at prepack; do not edit it). Verify that `pnpm cli:test` stays green.

## 4. Read-path flip and monorepo migration (one commit, design D1, D4–D6)

- [x] 4.1 RED: rename the 84 CLI test fixtures with the D5 `git mv` loop, and update the 36 test files (101 hits) to the `.module.yaml` name. Add failing tests:
  - `loadSchema` fails, naming the expected `<m>.module.yaml`; when `<m>.aurora.yaml` exists, the error also names it and `catalyst upgrade`;
  - cross-BC relation discovery skips `*.aurora.yaml`;
  - sheets pull writes `<m>.module.yaml`, and push/diff read only `*.module.yaml`.

  Verify the scoped tests fail.
- [x] 4.2 GREEN, code:
  - set `SCHEMA_DEFINITION_EXTENSION = '.module.yaml'` in `generator/domain/config.ts`;
  - import it in `sheets/sync/sheet-to-yaml.ts` (3 sites), `sheets/sync/yaml-to-sheet.ts` and `commands/sheets/diff.ts` (no literal left);
  - add the `loadSchema` hint;
  - rename the suffix in the 6 handler error strings of `front.handler.ts` and `back.handler.ts`, and in `packages/cli/src` comments;
  - verify the 4.1 scoped tests pass.
- [x] 4.3 GREEN, templates: by hand, change `.aurora.yaml` to `.module.yaml` in the 100 `@source` lines and the 1 `derived from` line under `packages/cli/src/templates/codegen/`, without touching any whitespace-control tag (eta-templating skill). Verify that `rg -n '\.aurora\.yaml' packages/cli/src/templates/codegen` returns nothing.
- [x] 4.4 Run `pnpm cli:build`, then the D4 one-off command from the worktree root. Verify:
  - the printed result lists 116 renames;
  - `fd -H -g '*.aurora.yaml' blueprint` returns nothing;
  - `git status` shows renames under `blueprint/`, rewritten headers in `backend/`, `frontend/`, the goldens and the mirrors, and changed `.lock.json` files.
- [x] 4.5 Verify `pnpm cli:test` is green (the baseline goldens now match the new templates). Then verify no `.origin` noise: `catalyst generate back module --name=iam/account --noGraphQLTypes` and the front equivalent (`node packages/cli/bin/run.js`) produce no new `.origin` for files whose lock matched. Discard any regeneration output with `git checkout -- .`, then commit steps 4.1–4.4 together as `feat(cli)!: read module definitions only from <module>.module.yaml`.

## 5. Package mirrors (design D6)

- [x] 5.1 Run `node scripts/packager/publish.mjs`. Verify:
  - `rg -l '\.aurora\.yaml' packages/cli/src/templates/{backend,frontend,monorepo}` returns only the mirrored "present on purpose" paths of design D9;
  - `pnpm test:packager` is green, and update `scripts/packager/lib/manual-sidecar.test.mjs:81` first if it names the old suffix;
  - the `git status --porcelain -- packages/cli/src/templates/{backend,frontend,monorepo}` check of `cli-template-drift-check.yml` is clean after a second `publish.mjs` run.

  Commit.

## 6. Harness scripts and routing rule (design D7, D8)

- [x] 6.1 RED: add failing tests where tests exist:
  - `.claude/hooks/architecture-checkpoint.test.ts`: a `blueprint/<bc>/<m>.module.yaml` makes the path classify as generated, and `listYamlAggregates` lists `*.module.yaml` only;
  - `scripts/manual/dossier.test.ts`: `blueprint/<bc>/<m>.module.yaml` maps to module `<m>`.

  Verify they fail with `pnpm test:hooks` and `pnpm test:manual`.
- [x] 6.2 GREEN: declare `const MODULE_FILE_SUFFIX = '.module.yaml'` once in each of `scripts/manual/dossier.ts`, `scripts/business-rules/document.ts` and `.claude/hooks/architecture-checkpoint.ts`, and use it at every former literal site. Verify `pnpm test:hooks` and `pnpm test:manual` are green, and that `scripts/business-rules/document.ts`, run for one existing aggregate (for example `iam/account`), finds its `blueprint/iam/account.module.yaml` and does not print the "No existe" error.
- [x] 6.3 `git mv .claude/rules/route-aurora-yaml.md .claude/rules/route-module-yaml.md`, set its frontmatter `paths` glob to `blueprint/**/*.module.yaml`, and update the rules list of the root `CLAUDE.md` footer index. Verify by reading a `blueprint/<bc>/<m>.module.yaml` in a fresh session that the rule loads. Commit 6.1–6.3.

## 7. Mechanical substitution (design D9)

- [x] 7.1 Re-measure the lock state of the files in `backend/` and `frontend/` that mention the suffix outside the template shapes. Design D9 measured 12 files listed in a lock, all already mismatched. Apply `nextLockIntegrity` to any file that matches by now.
- [x] 7.2 Substitute `.aurora.yaml` → `.module.yaml` in:
  - `.claude/` (skills, rules, hooks and their tests, agents, commands, `REGISTRY.md`);
  - `scripts/`;
  - the root and `packages/cli` `CLAUDE.md`, READMEs, `docs/`;
  - `openspec/specs/` (23 files);
  - `blueprint/**` docs (business-rule `### Implementa` paths, `CONTEXT.md`, `blueprint/harness-rules/protocol-flows.md`, a broken-path edit only);
  - comments in `backend/` and `frontend/`;
  - the four active changes `add-encrypted-property-type`, `add-tools-unsaved-secret-connection-test`, `extend-iam-account-form-with-user-and-tooltips` and `generate-date-type-as-real-date-column`.

  In `.claude/skills/catalyst-cli/references/schema-versioning.md`, change only the text about this repository's files: the catalog JSON snippet documents the external SchemaStore catalog and stays. Do not touch any path listed out of scope in design D9.
- [x] 7.3 Run `pnpm br:generate`, `pnpm br:validate`, `pnpm hr:generate` and `pnpm hr:validate`. Verify each validate exits 0 with no warning, and that the business-rules audit reports no missing `### Implementa` path.
- [x] 7.4 Invoke the `catalyst-update-skill-registry` skill (SKILL.md files changed). Verify that `REGISTRY.md` matches the skills on disk.
- [x] 7.5 Add a `### Changed` **BREAKING** entry under `[Unreleased]` in `packages/cli/CHANGELOG.md`: module files are `<module>.module.yaml`, `catalyst upgrade` migrates them and refuses a dirty tree, and editors lack schema validation until the SchemaStore follow-up lands. Verify the entry with `rg -n 'module.yaml' packages/cli/CHANGELOG.md`.
- [x] 7.6 Rerun `node scripts/packager/publish.mjs` (the substitution touched mirrored `.claude/`, `CLAUDE.md` and docs). Verify that `pnpm test:packager`, `pnpm test:hooks` and `pnpm cli:test` are green, then commit 7.1–7.6.

## 8. External follow-up (design D10)

- [x] 8.1 (T-383) Create a Backlog task, with the `catalyst-backlog` skill, for the SchemaStore `fileMatch` update. It adds a path-qualified glob such as `**/blueprint/*/*.module.yaml` and keeps `*.aurora.yaml` while unmigrated projects exist. Entry point: `scripts/publish-to-schemastore.js` in the `aurora-json-schema` repository. It also owns the catalog snippet in `.claude/skills/catalyst-cli/references/schema-versioning.md`. Verify that the task exists, with its id recorded in this checkbox. Nothing is implemented here.

## 9. Verification

- [x] 9.1 Final search, run from the worktree root:

  ```bash
  rg --hidden -l '\.aurora\.yaml' -g '!.git' -g '!node_modules' -g '!openspec/changes/archive/**' -g '!.backlog/**' -g '!backend/src/database/migrations/**/*.sql'
  ```

  It must return only the "present on purpose" paths of design D9 and their packager mirrors:
  - `packages/cli/src/generator/domain/module-file-migration.ts` and its test;
  - `schema-loader.ts` (hint) and its test;
  - `packages/cli/CHANGELOG.md`;
  - `.claude/skills/catalyst-cli/references/schema-versioning.md`;
  - `openspec/changes/rename-module-files-to-module-yaml/**`.

  Also `fd -H -g '*.aurora.yaml' -E node_modules` must return nothing, and `git diff --stat main -- aurora.yaml aurora.lock.yaml packages/cli/aurora.example.yaml` must be empty (acceptance criterion 3).
- [x] 9.2 SPEC CONFORMITY: in FRESH context, not by the implementer, a read-only verifier (Read/Grep/Glob plus Bash for scoped tests; it never edits) walks every requirement and scenario of `specs/cli-scaffold-upgrade`, `specs/module-generation-cli` and `specs/field-schema-generator`. It classifies each as implemented, partial or missing, citing file:line and the covering test. Checked boxes here are not evidence. Any partial or missing item goes back to implementation before 9.3.
- [x] 9.3 Final gate, Complex change: `judgment-day` (two blind judges, orchestrator verifies every severe finding, fix, one scoped re-judge), plus `/code-review high`, because the diff touches `packages/`. The judges also check test quality: each new test must fail if the logic it covers breaks. Fix verified findings, and confirm `pnpm cli:test`, `pnpm test:packager`, `pnpm test:hooks` and `pnpm test:manual` are green before the PR.
