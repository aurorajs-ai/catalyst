## ADDED Requirements

### Requirement: The distributed template ships the catalog-check workflow

The emitted monorepo template MUST contain `.github/workflows/business-rules-check.yml`, byte-equal to
this repository's own copy, as part of the `aurora/scaffold` commit. Its content MUST NOT reference a
file that exists only in this repository. The template copy is a tracked generated artifact under the
mirror's drift gate (HR-ARTIFACTS-001).

#### Scenario: The template carries the catalog-check workflow

- **WHEN** the packager finishes and `packages/cli/src/templates/monorepo/` is inspected
- **THEN** it holds `.github/workflows/business-rules-check.yml`, byte-equal to the repository's own copy

#### Scenario: The drift check runs when the workflow changes

- **WHEN** a pull request changes only `.github/workflows/business-rules-check.yml`
- **THEN** `cli-template-drift-check.yml` runs, since its `paths:` filter lists the workflow

#### Scenario: An installed project receives the workflow on upgrade

- **WHEN** a project created before this change runs `catalyst upgrade` with a CLI that includes it
- **THEN** the `aurora/scaffold` merge adds `.github/workflows/business-rules-check.yml` to the project

### Requirement: The catalog-check workflow runs the catalog validations on Node 26

On every triggering pull request, `.github/workflows/business-rules-check.yml` MUST run `br:validate`,
`processes:validate`, `manual:compile`, the index sync check (`br:generate` plus a diff that ignores the
timestamp lines), and `br:validate:citations` as advisory. It MUST use the same Node version as the
template's other workflows (26). It MUST NOT run the frontend import-cycle check
(`pnpm --filter aurora-front cycles`): the pre-commit hook that runs it ships byte-equal in the template.

#### Scenario: The job fails on a broken catalog

- **WHEN** a triggering pull request leaves `processes:validate` or `manual:compile` failing
- **THEN** the job fails, while a failing `br:validate:citations` alone does not fail it

### Requirement: The catalog-check workflow runs on every input of a catalog validation

The `pull_request.paths` filter of `.github/workflows/business-rules-check.yml` MUST list every file
that feeds one of its validations. Besides the business-rules sources and scripts, that includes
`blueprint/*/processes.yaml`, `blueprint/*/actions.yaml`, `blueprint/*/manual/**`, `docs/manual/**`,
`frontend/public/i18n/**`, `scripts/manual/**`, `scripts/_catalog-runtime/**` (the parser the
validators import), `frontend/src/app/domains/admin/navigation-data.ts`,
`frontend/src/app/project.composition.ts` (the navigation of the project's own bounded contexts) and
`frontend/src/app/domains/admin/apps/*/*.navigation.ts`.

#### Scenario: A removed navigation route still referenced by an action fails the pull request

- **WHEN** a pull request removes a route from a `*.navigation.ts` while `blueprint/<bc>/actions.yaml`
  still declares an action with that route
- **THEN** the workflow runs and `manual:compile` fails the job

#### Scenario: A pull request that changes only actions.yaml runs the workflow

- **WHEN** a pull request changes only `blueprint/<bc>/actions.yaml`, declaring a route no navigation
  item has
- **THEN** the workflow runs and `manual:compile` fails the job
