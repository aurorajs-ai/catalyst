# Tasks

## 1. Make the workflow generic and complete its trigger

- [x] 1.1 Rewrite the header comment of `.github/workflows/business-rules-check.yml` so it keeps the decision (semantic tension detection stays in `/business-rules:audit`) without citing `openspec/changes/add-business-rules-system/design.md`. Verify: `grep -n "openspec/changes" .github/workflows/business-rules-check.yml` prints nothing.
- [x] 1.2 Add `blueprint/*/actions.yaml`, `docs/manual/**` and `frontend/public/i18n/**` to its `pull_request.paths`. Verify: a picomatch (or equivalent) check of `blueprint/production-planning/actions.yaml`, `docs/manual/es/intro.md` and `frontend/public/i18n/production-planning/es.json` against the list matches all three.

## 2. Ship the workflow through the packager mirror (test-first)

- [x] 2.1 RED: add a case to `scripts/packager/monorepo-mirror-artifacts.test.mjs` asserting the template holds `.github/workflows/business-rules-check.yml` byte-equal to the repository's copy (same shape as the graph-workflow case). Verify: `pnpm test:packager` fails on that case.
- [x] 2.2 GREEN: add `.github/workflows/business-rules-check.yml` to the `copyMonorepo()` glob list in `scripts/packager/monorepo.mjs`, with a comment that it travels to every project and must stay generic; update the comment on the graph workflow that says the other workflows are this repository's own CI. Regenerate the mirror (`node scripts/packager/monorepo.mjs`). Verify: the case of 2.1 passes.
- [x] 2.3 Add `.github/workflows/business-rules-check.yml` to the `paths` of `.github/workflows/cli-template-drift-check.yml`. Verify: `scripts/packager/drift-check-paths.test.mjs` fails before this edit and passes after it; then the whole `pnpm test:packager` and `pnpm cli:test` pass.
- [x] 2.4 Update `scripts/packager/README.md` so it names the workflows that travel to a project and why. Verify: the README lists both `backlog-graph.yml` and `business-rules-check.yml`.

## 3. Verify the behavior end to end

- [x] 3.1 Reproduce the tradichem PR #38 case locally: in the worktree, make an action of a `blueprint/<bc>/actions.yaml` point at a route no navigation item has, run `pnpm manual:compile`, see the "which no navigation item has" error, and revert. Verify: the command output, recorded in the task notes.
- [ ] 3.2 With the owner's explicit OK, open a throwaway draft pull request from `task/T-475` that changes only one `actions.yaml` route; see `Business rules — structural check` trigger and fail on `manual:compile`; close it and delete its branch. Verify: the run URL, recorded in the task notes.
- [x] 3.3 Run the worktree's CLI build (`node <worktree>/packages/cli/bin/run.js upgrade`) on a disposable clone of a real project or a project created with the previous CLI; confirm the `aurora/scaffold` merge adds `.github/workflows/business-rules-check.yml`, and that `br:validate`, `processes:validate` and `manual:compile` pass there. Verify: the file in the merged tree and the command outputs, recorded in the task notes.

## 4. Review gates

- [ ] 4.1 SPEC CONFORMITY: a fresh-context, read-only verifier walks every requirement and scenario of `specs/scaffold-harness-runtime/spec.md` and classifies each as implemented, partial or missing, with file:line and the covering test or recorded evidence. Any partial or missing item goes back to implementation before 4.2.
- [ ] 4.2 FINAL verification: `judgment-day` in single-judge mode, fresh context, with T-475's acceptance criteria as the checklist; fix every verified finding.

## Workflow follow-up

- Tick T-475's acceptance criteria with their evidence before opening the pull request (#5 and #6 are already recorded in its notes and in design.md).
- `/processes:check` and `/business-rules:check` for criterion #7; `catalyst-docs-from-spec` for criterion #8.
- `/openspec-archive-change` after the merge.
