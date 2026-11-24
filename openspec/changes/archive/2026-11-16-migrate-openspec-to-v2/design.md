# Design

## Context

See proposal.md (Why). Measured state that shapes the approach:

- `openspec update --dry-run` (2.0) adds `.agents/skills/.openspec-target` and five `.agents/skills/openspec-*/SKILL.md`, turns `.claude/skills/openspec-*` into directory symlinks and deletes the five `.claude/commands/opsx/*.md`. None of those files carries a project edit today: the only one (commit 1ad8c8f614, the explore archive-search step) was overwritten by commit 9cb405355b on 2026-08-28 with no incident since, so this change removes the `skill-trigger-injection` requirement that names it instead of restoring it (YAGNI).
- Under 2.0, `openspec/config.yaml` reads the same, `openspec validate` is green on the 223 specs, and the archive and spec formats are unchanged. 2.0 adds `operations.{apply,archive}.guidance` (arrays of strings, `dist/core/project-config.js`); the archive skill runs `openspec instructions archive --change <name> --json` first and follows `operationGuidance` as advisory input (`dist/core/templates/workflows/archive-change.js`). There is no `operations.propose` or `operations.explore`.
- The scaffold mirror `packages/cli/src/templates/monorepo/` is produced by `scripts/packager/monorepo.mjs` (fast-glob over `.claude/**`, copied with `fse.copy`; `.agents/` is not globbed) and guarded by `cli-template-drift-check.yml`. It is regenerated with `node scripts/packager/publish.mjs`, never by hand.
- The `harness` bounded context has no `processes.yaml` and no business rules (`blueprint/business-rules-index.json` has no `harness` entry).

## Goals / Non-Goals

**Goals:**

- The repository and the docs repository run the files OpenSpec 2.0 generates, and no live harness file points to a command that no longer exists.
- Post-archive steps stop being checkboxes that cannot be ticked before archive.

**Non-Goals:**

- No OpenSpec version gate in `.claude/hooks/check-required-setup.ts`: it keeps checking only that `openspec` is installed, and its install command already installs 2.0. No incident of a 1.x CLI against 2.0 skills exists (the 2.0 archive skill already tolerates an older CLI).
- Historical text is not rewritten: `openspec/changes/archive/`, `.backlog/`, and the artifacts of other in-flight changes (`add-bpp-supplier-document-flow`, `extend-iam-account-form-with-user-and-tooltips`). The four main specs that name `/opsx` change through this change's deltas at archive, not by hand.
- `backend/src/@app/hub/app/application/update/hub-update-app-by-id.handler.ts` and its copy in `packages/cli/src/templates/backend/packages/hub/` keep their comment about `/opsx:archive` of the archived change `add-hub-app-edit`: it is historical prose in bounded-context code, and the hub package template is not the monorepo scaffold this change regenerates.
- `scripts/backlog/task-view.test.ts` keeps `path:opsx`: it is a sample of an invalid label value, not a command reference.

## Decisions

### D1. Take the 2.0 output as generated, commit it unchanged

`openspec update` owns `.agents/skills/openspec-*`, the symlinks and the command deletion. Nothing project-specific goes into those files, because the next update overwrites it (that is how the archive-search step was lost). Alternative rejected: re-applying project edits to the generated skills — it repeats the loss on every update.

### D2. Project-specific workflow behavior lives only in project-owned files

Anything the project adds to the workflow needs a home that `openspec update` does not touch. Here that is only the post-archive steps, which go into `operations.archive.guidance` (D3). The lost explore archive-search step is not restored anywhere: its requirement is removed (spec `skill-trigger-injection`), because no incident stands behind it.

### D3. Post-archive steps move from `rules.tasks` to `operations.archive.guidance`

The two `rules.tasks` entries that schedule `/business-rules:promote` and `catalyst-docs-from-spec` after archive are removed; `operations.archive.guidance` gets two entries with the same conditions (rule change declared in `## Business rules affected`; aurora-catalyst only, framework/harness/CLI/core path list unchanged) and the instruction to record the outcome (promoted rule ids or `sin cambios`; docs pull request number or `sin cambios`) in the change's Backlog task. Why: 2.0's tasks instruction tracks only work completable before archive and puts post-archive steps in an untracked `## Workflow follow-up`; a checkbox for it is unreachable by design (36 of 115 archived boxes stayed unticked). The Backlog task is the record that outlives the change and is already closed with a «Registro de ejecución» block.

Trade-off: guidance is advisory — the archive skill follows applicable entries but nothing enforces them. That is the same strength as today's unticked checkboxes, now placed where the archiving agent reads it at the moment it can act.

The generated scaffold receives the same `config.yaml`; the docs step is scoped "only in aurora-catalyst" in its own text, as it is today, so a scaffolded project ignores it (spec `sdd-workflow-integration`).

### D4. SPEC CONFORMITY and final verification stay in `rules.tasks`

Measured against the 2.0 tasks instruction with this change's own `tasks.md`: those tasks check integration across groups, which 2.0 allows in the final group ("a final group is for integration checks only"). Each implementation group still lands its own tests and docs. A short comment in `config.yaml` beside `rules.tasks` records that result (acceptance criterion #2).

### D5. Rename by mapping, rewrite where the text describes the old mechanism

`/opsx:propose` → `/openspec-propose`, `/opsx:explore` → `/openspec-explore`, `/opsx:apply` → `/openspec-apply-change`, `/opsx:archive` → `/openspec-archive-change`, `/opsx:sync` → `/openspec-sync-specs`. Passages that describe post-archive steps as tasks (root `CLAUDE.md` Business rules section, `docs/business-rules/ARCHITECTURE.md`, `catalyst-business-rules-guard`, the docs page `business-rules-architecture` in both languages) are rewritten to the present state (D3), not only renamed — docs describe the current state only.

### D6. The scaffold mirror is regenerated, and the packager is measured, not pre-fixed

Hypothesis: fast-glob follows symlinks by default, so it lists `.claude/skills/openspec-*/SKILL.md` through the directory symlink and `fse.copy` copies a regular file; `.agents/` is never globbed. The mirror is regenerated with `node scripts/packager/publish.mjs` after all source edits, then measured (`pnpm test:packager`, `find … -type l`, content comparison with the source skills). Only if the hypothesis fails is the packager changed, test-first in `scripts/packager/monorepo.test.mjs`. HR-ARTIFACTS-001 COMPLY: the mirror stays a generated artifact behind its drift gate.

### D7. Test strategy

No new logic is written. The touched tests are content assertions over strings this change edits, so they are updated first and must fail against the old string before the source changes:

- `scripts/backlog/prompt.test.ts` asserts the dispatcher prompt names `/openspec-apply-change` and never a second `/openspec-propose` → `pnpm test:backlog`.
- `.claude/hooks/__fixtures__/br-hr-regression-baseline.txt` is the golden output of `inject-prompt-context.ts` → `pnpm test:hooks`.
- Packager → `pnpm test:packager`.
- Also run `pnpm test:contracts` (a comment in `openspec-spec-headers.test.ts` changes) and `openspec validate --all`.

### D8. Docs repository in its own branch and pull request

The docs repository (`/Users/carlos/Projects/aurora/docs`) is a separate git repository with its own `openspec/`. Its work runs in a worktree on its own branch: `openspec update`, the renames in README, `catalyst-docs-from-spec`, the five ES/EN page pairs, and its own `REGISTRY.md` regeneration with its `catalyst-update-skill-registry` skill.

## Risks / Trade-offs

- [The packager copies a symlink or misses the skills] → measured in D6 before the mirror is committed; the fix goes in the packager with a failing test first.
- [The drift check on CI sees a different tree than the local run because of the symlinks] → the drift workflow runs the same packager on a Linux checkout where git materializes the symlinks; the pull request's drift check is the measurement.
- [Archive guidance is advisory and an agent skips it] → the outcome line in the Backlog task makes a skipped step visible at task close, where today an unticked box in an archived file is not.
- [A developer still on 1.11 runs the 2.0 skills] → the 2.0 skills tolerate an older CLI; `check-required-setup.ts` already prints the install command.

## Migration Plan

1. `openspec update` in aurora-catalyst; commit the generated files alone, so the diff of the generated output is reviewable apart from the hand edits.
2. Config, renames, tests and fixture; regenerate the mirror; measure the packager.
3. Docs repository: update, renames, registry; its own pull request.
4. Rollback: revert the commits; `openspec update` under 1.11 regenerates the old files.
