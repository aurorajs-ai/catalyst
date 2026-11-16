# Tasks

## 1. OpenSpec 2.0 generated files in aurora-catalyst

- [x] 1.1 Confirm `openspec --version` prints `2.0.0`, run `openspec update` from the worktree root, and verify: `.agents/skills/.openspec-target` and the five `.agents/skills/openspec-{apply-change,archive-change,explore,propose,sync-specs}/SKILL.md` exist; `find .claude/skills -maxdepth 1 -type l` lists exactly the five `openspec-*` entries and `test -f .claude/skills/openspec-<name>/SKILL.md` succeeds through each link; `.claude/commands/opsx/` no longer exists (AC #1)
- [x] 1.2 Commit the generated output alone (no hand edit in that commit) and verify `openspec validate --all` stays green

## 2. Post-archive guidance in `openspec/config.yaml`

- [x] 2.1 In `openspec/config.yaml`, remove the two post-archive entries from `rules.tasks` (`/business-rules:promote` after archive; `catalyst-docs-from-spec` after archive) and add `operations.archive.guidance` with two entries carrying the same conditions — a rule change declared in `## Business rules affected`; aurora-catalyst only, with the current framework/harness/CLI/core path list — and the instruction to record the outcome (promoted rule ids or `sin cambios`; docs pull request number or `sin cambios`) in the change's Backlog task, not in `tasks.md` (design D3). Verify `openspec instructions archive --change migrate-openspec-to-v2 --json` returns both entries in `operationGuidance`, `openspec instructions tasks --change migrate-openspec-to-v2 --json` returns no rule that schedules a task after archive, and neither command prints a config warning
- [x] 2.2 Rename the `/opsx:*` mentions inside `context` and `rules` to the `/openspec-*` skills (design D5), keeping every Business Rules and Harness Rules instruction for proposal, design and specs unchanged; verify `grep -n opsx openspec/config.yaml` returns nothing and `git diff openspec/config.yaml` shows no other wording change in those entries
- [x] 2.3 Add a short comment beside `rules.tasks` recording the measurement made with this change's own `tasks.md`: the SPEC CONFORMITY and final verification tasks are integration checks, which the 2.0 tasks guidance allows in the last group, so those rules stay (design D4, AC #2); verify `openspec validate --all` stays green

## 3. Dispatcher prompt and prompt-context hook

- [x] 3.1 Update `scripts/backlog/prompt.test.ts` so its assertions expect `/openspec-propose` and `/openspec-apply-change <name>` (and "never a second `/openspec-propose`") instead of the `/opsx:*` names; run `pnpm test:backlog` and see those assertions FAIL against the unchanged prompt
- [x] 3.2 Update the `/opsx:*` strings in `scripts/backlog/prompt.ts` to the `/openspec-*` skills; verify `pnpm test:backlog` passes
- [x] 3.3 Update the reminder line in `.claude/hooks/__fixtures__/br-hr-regression-baseline.txt` to name `/openspec-archive-change`; run `pnpm test:hooks` and see the regression baseline test FAIL against the unchanged hook
- [x] 3.4 Update the same reminder in `.claude/hooks/inject-prompt-context.ts`; verify `pnpm test:hooks` passes
- [x] 3.5 Rename the `/opsx:*` mentions in `.claude/hooks/check-required-setup.ts` (`REQUIRED_CLI.why` and its doc comments), `scripts/business-rules/audit.ts` and `scripts/contracts/openspec-spec-headers.test.ts` (comments only); verify `pnpm test:hooks` and `pnpm test:contracts` pass

## 4. Skills, commands and project documentation

- [x] 4.1 Rename the `/opsx:*` mentions in `.claude/skills/catalyst-backlog/{SKILL.md,frontier-worker-addendum.md}`, `.claude/skills/catalyst-delegation/SKILL.md`, `.claude/skills/catalyst-harness-rules-guard/{SKILL.md,references/enforcement.md,references/format.md}` (frontmatter `description` and `auto_invoke` included) and `.claude/commands/business-rules/promote.md`; verify `grep -rn opsx` over those files returns nothing
- [x] 4.2 In `.claude/skills/catalyst-business-rules-guard/{SKILL.md,references/workflow.md}`, rename the commands and rewrite every passage that describes `/business-rules:promote` as a task scheduled in `tasks.md` so it describes the archive guidance and the Backlog-task record (design D3, D5); verify by grep that no `opsx` and no "final task" wording for promote remains
- [x] 4.3 In the root `CLAUDE.md`, rename every `/opsx:*` mention and rewrite the Business rules paragraph to the archive-guidance mechanism (design D3, D5); verify `grep -n opsx CLAUDE.md` returns nothing
- [x] 4.4 In `README.md`, `docs/business-rules/ARCHITECTURE.md` and `docs/business-rules/MIGRATION.md`, rename the commands and rewrite the passages that say archive must be followed by a promote task to the present mechanism (design D5); verify `grep -n opsx` over the three files returns nothing
- [x] 4.5 After 4.7–4.8, regenerate `.claude/skills/REGISTRY.md` with the `catalyst-update-skill-registry` skill (`.claude/skills/catalyst-update-skill-registry/SKILL.md`) — never by hand — and regenerate the root `CLAUDE.md` skills index by running `.claude/scripts/generate-skills-index.ts`; verify both list the five `openspec-*` skills, the index no longer lists the removed `opsx` commands, and neither contains `opsx` (AC #6)
- [x] 4.6 Run the live-file search of spec `sdd-workflow-integration` over the source tree (excluding `openspec/changes/`, `.backlog/`, `node_modules/` and `packages/cli/src/templates/`); verify it returns only the exclusions listed in design Non-Goals (AC #4, source side)
- [x] 4.7 In `.claude/scripts/generate-skills-index.test.ts`, add a test where a skill directory is a symlink to a directory holding its `SKILL.md` (the OpenSpec 2.0 layout) and assert the generated index lists it; run `pnpm test:skills-index` and see it FAIL against the unchanged script
- [x] 4.8 Fix `.claude/scripts/generate-skills-index.ts` so a symlinked skill directory is discovered like a real one (today `Dirent.isDirectory()` is `false` for a symlink, so the `startup` hook drops the five `openspec-*` skills from the `CLAUDE.md` index on every new session); verify `pnpm test:skills-index` passes

## 5. Scaffold mirror and packager

- [x] 5.1 Regenerate the mirror with `node scripts/packager/publish.mjs` (never by hand) and verify in `packages/cli/src/templates/monorepo/`: each `.claude/skills/openspec-*/` is a real directory with a regular `SKILL.md` equal to the source (`diff -r` against `.agents/skills/openspec-*`); `find packages/cli/src/templates/monorepo -type l` prints nothing; no `.agents/` exists; `.claude/commands/opsx/` no longer exists (spec `scaffold-harness-runtime`, AC #3)
- [x] 5.2 After 4.5–4.8, regenerate the mirror again with `node scripts/packager/publish.mjs`; verify `pnpm test:packager` passes and `grep -rn "opsx:" packages/cli/src/templates/monorepo` returns nothing (AC #4, template side). The bare phrase `opsx` in the trigger line of the OpenSpec-generated `openspec-*` skills is not a command reference and is not edited (design D1)
- [x] 5.3 If any check of 5.1 or 5.2 fails, write the failing assertion in `scripts/packager/monorepo.test.mjs` first, see it fail, then fix `scripts/packager/monorepo.mjs` and rerun 5.1–5.2 (design D6, HR-ARTIFACTS-001); if every check passed, record "hypothesis held, packager unchanged" in task T-404

## 6. Docs repository (`/Users/carlos/Projects/aurora/docs`)

- [x] 6.1 Create a worktree on its own branch in the docs repository, run `openspec update` there, and verify its `.agents/skills/openspec-*`, the `.claude/skills/openspec-*` symlinks resolve, and `.claude/commands/opsx/` is gone (AC #1)
- [x] 6.2 Rename the `/opsx:*` mentions in `README.md`, `.claude/skills/catalyst-docs-from-spec/SKILL.md` (its trigger becomes the archive-guidance step, not a final `tasks.md` step) and the five page pairs under `src/content/docs/{es,en}/` (`guides/workflow/maintain-business-rules`, `concepts/workflow/business-rules-overview`, `concepts/workflow/governance-artifacts`, `concepts/workflow/business-rules-architecture`, `reference/harness/index`), rewriting the `config.yaml` description in `business-rules-architecture` to the present `rules` and `operations.archive.guidance`; verify `grep -rn opsx` outside `openspec/changes/archive/` returns nothing (CLAUDE.md included) and `pnpm verify` passes (AC #5)
- [x] 6.3 Apply the 4.8 fix to the docs repository's own `.claude/scripts/generate-skills-index.ts` (a different copy, with no test file there); then regenerate its `.claude/skills/REGISTRY.md` with its own `catalyst-update-skill-registry` skill — never by hand — and its `CLAUDE.md` skills index by running the script; verify both list the five `openspec-*` skills, the index no longer lists the removed `opsx` commands, and neither contains `opsx:` (AC #6)
- [x] 6.4 Open the docs pull request to `main` and record its number in task T-404

## 7. Harness review

- [x] 7.1 Run `/processes:check` and `/business-rules:check` over this branch and record the outcome (`sin cambios` or `actualizados <ids>`) in task T-404 (AC #7)

## 8. Verification

- [x] 8.1 Integration check across groups: `openspec validate --all`, `pnpm test:backlog`, `pnpm test:hooks`, `pnpm test:contracts`, `pnpm test:packager` all pass, and the live-file search of spec `sdd-workflow-integration` over both repositories returns only the design Non-Goals exclusions
- [x] 8.2 SPEC CONFORMITY — in FRESH context, not by the implementer, a read-only verifier (Read/Grep/Glob plus Bash for scoped tests) walks every requirement and scenario of this change's delta specs and classifies each as implemented, partial or missing with evidence (file:line and the covering test or command output); checked boxes do not count as evidence. Any partial or missing item goes back to its group before 8.3
- [x] 8.3 FINAL verification — in FRESH context, not by the implementer: one blind `judgment-day` judge (single-judge mode) over the diff of both repositories, plus `/code-review high` because the diff touches `packages/`; fix the verified findings and rerun 8.1

## Workflow follow-up

- Archive the change with `/openspec-archive-change` after 8.3 passes.
- Business rules: run `/business-rules:promote` only if the proposal's `## Business rules affected` declares a rule change; this change declares `None`, so record `sin cambios` in task T-404.
- Framework documentation: this change touches `.claude/`, `scripts/`, `CLAUDE.md` and `openspec/config.yaml`, so document the archived change with the docs repository's `catalyst-docs-from-spec` skill and record the docs pull request number (or `sin cambios`) in task T-404.
