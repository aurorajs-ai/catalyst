# Design

## Context

See proposal.md - Why. The monorepo template is not hand-written: `scripts/packager/monorepo.mjs`
(`copyMonorepo()`) mirrors an explicit glob list of this repository's root into
`packages/cli/src/templates/monorepo/`, and `cli-template-drift-check.yml` fails any pull request whose
committed mirror differs from a fresh regeneration. Today the list carries one workflow,
`backlog-graph.yml`; the comment beside it states that the other workflows are this repository's own CI.

`business-rules-check.yml` runs only package scripts that the template already ships
(`br:validate`, `processes:validate`, `manual:compile`, `br:generate`, `br:validate:citations`) and uses
`NODE_VERSION: 26`, like `backlog-graph.yml`. Its only Catalyst-specific content is a header comment
that cites `openspec/changes/add-business-rules-system/design.md`.

`manual:compile` (`scripts/manual/compile.ts`) reads `blueprint/<bc>/manual/**` (chapters and tours),
`blueprint/<bc>/actions.yaml`, `blueprint/<bc>/processes.yaml`, `docs/manual/**`,
`frontend/src/app/domains/admin/navigation-data.ts` and the `*.navigation.ts` files it imports, and
`frontend/public/i18n/<scope>/<lang>.json` to resolve navigation labels. The workflow's `paths` filter
misses `actions.yaml`, `docs/manual/**` and `frontend/public/i18n/**`.

## Goals / Non-Goals

**Goals:**

- One workflow file, owned by this repository, that runs unchanged in Catalyst and in every project.
- The `paths` filter triggers on every input of the validations the workflow runs.

**Non-Goals:**

- The frontend import-cycle check in CI (decided in explore: no incident, the pre-commit covers it).
- `schema-drift-check.yml` in the template: tracked separately as T-478.
- Any change to the validation scripts themselves.

## Decisions

### D1. Mirror the file instead of a template copy or a generalized template

Add `.github/workflows/business-rules-check.yml` to the `copyMonorepo()` glob list, with a comment
saying it travels to every project and must stay generic.

Alternatives:

- **Hand-written copy under `packages/cli/src/templates/monorepo/.github/workflows/`.** The mirror owns
  that directory: the next regeneration does not produce the file, and the drift check reports it.
  Two copies would also drift apart in content.
- **A generalized `.eta` template rendered by the CLI.** Nothing in the file varies per project, so
  there is nothing to parameterize; it adds a render step for no input.

The template copy is a tracked generated artifact, and HR-ARTIFACTS-001 requires a drift gate for one.
`cli-template-drift-check.yml` is that gate, provided its `paths` list the source file:
`scripts/packager/drift-check-paths.test.mjs` already fails when a `copyMonorepo()` glob is missing from
those `paths`, so adding the glob forces the workflow edit.

The explicit consent for this artifact is recorded in the notes of T-475 (2026-12-04).

### D2. Keep the file generic

Rewrite the header comment so it states the decision (semantic tension detection is not automated; it
lives in `/business-rules:audit`) without the path to Catalyst's archived change. Every other line
already resolves in a project.

### D3. Extend the `paths` filter with the missing inputs

Add `blueprint/*/actions.yaml`, `docs/manual/**` and `frontend/public/i18n/**`. The existing
`frontend/src/app/domains/admin/apps/*/*.navigation.ts` glob already matches tradichem's
`production-planning.navigation.ts`, so PR #38 itself would have triggered the workflow; the gap there
was the missing workflow, and the `actions.yaml`-only case is the gap of the filter.

### D4. Test strategy

- **Packager (TDD).** First add a failing case to `scripts/packager/monorepo-mirror-artifacts.test.mjs`
  that asserts the template holds `business-rules-check.yml` byte-equal to the repository's copy (same
  shape as the existing graph-workflow case). Then add the glob, regenerate the mirror and see it pass.
  `drift-check-paths.test.mjs` then fails until `cli-template-drift-check.yml` lists the file. Runner:
  `pnpm test:packager`. The task's declared command, `pnpm cli:test`, runs too, since the template
  content changes.
- **Workflow trigger and failure (acceptance #2).** A YAML `paths` filter has no unit test that would
  fail on a broken validation, so it is verified by running it: (a) locally, break a route reference in
  a copy and see `pnpm manual:compile` fail with the "no navigation item has" error; (b) on GitHub, a
  throwaway draft pull request from `task/T-475` that changes only an `actions.yaml` route, to see the
  workflow trigger and fail, then close it. Step (b) opens a pull request, so it waits for the owner's
  explicit OK.
- **Upgrade delivery (acceptance #4).** Run the worktree's CLI build
  (`node <worktree>/packages/cli/bin/run.js upgrade`) on a disposable clone of a real project (or a
  project created with the previous CLI), and check that the `aurora/scaffold` merge adds the workflow.

## Risks / Trade-offs

- [Every future edit of `business-rules-check.yml` ships to every project on upgrade] → intended: one
  source, one behavior; the comment in `monorepo.mjs` warns that the file must stay generic.
- [A project with an empty catalog runs the job] → the validations pass on an empty catalog (no
  `processes.yaml`, no manual); to confirm on a scaffold during the upgrade check.
- [The filter now also triggers on i18n-only pull requests] → the job is a few minutes and only runs
  when an input of a validation changes.
