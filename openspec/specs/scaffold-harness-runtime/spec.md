# scaffold-harness-runtime Specification

## Purpose

The monorepo template the CLI distributes ships a FUNCTIONAL harness, not just its consumers: the
shared catalog runtime (`scripts/_catalog-runtime/`), the harness-rules CLIs
(`scripts/harness-rules/`), the harness-rules catalog with its machine index, the `hr:*` scripts, an
intact `.husky/pre-commit`, and the dependencies those scripts import. It also guards the surface
that let the gap ship unnoticed: every relative module specifier in an emitted code asset must
resolve inside the template, derived from the emitted tree rather than a hand-maintained list.
Enforced by `scripts/packager/monorepo.mjs` and its suite (`pnpm test:packager`).

## Requirements

### Requirement: The distributed template ships the shared catalog runtime

The emitted monorepo template MUST contain `scripts/_catalog-runtime/` in full, including its tests.
This is the runtime the `harness-rules-catalog` capability designates as the single source of the
parser, the frontmatter loader, the generic types and the repo-root helper for both catalogs, so a
template that omits it distributes consumers of a runtime that is not there.

#### Scenario: Runtime present in the emitted template

- **WHEN** the packager finishes and `packages/cli/src/templates/monorepo/scripts/_catalog-runtime/`
  is inspected
- **THEN** the directory exists and contains `index.ts`, `types.ts`, `repo-root.ts`, `glob.ts`,
  `parse.ts`, `frontmatter.ts`, `build-index.ts`, `catalog-index.ts`, `check-core.ts`, `cli.ts`,
  `validate.ts` and `README.md`

#### Scenario: Runtime tests travel with the runtime

- **WHEN** that same directory is inspected in the emitted template
- **THEN** it contains `build-index.determinism.test.ts`

### Requirement: The distributed template ships the harness-rules CLIs

The emitted monorepo template MUST contain `scripts/harness-rules/` in full, including its tests.

#### Scenario: Harness CLIs present in the emitted template

- **WHEN** `packages/cli/src/templates/monorepo/scripts/harness-rules/` is inspected
- **THEN** the directory exists and contains `generate-index.ts`, `validate-catalog.ts`, `check.ts`,
  `lint-barrels.ts`, `audit.ts` and `types.ts`

#### Scenario: Barrel-lint tests travel with the linter

- **WHEN** that same directory is inspected
- **THEN** it contains `lint-barrels.test.ts`

### Requirement: The distributed template ships the harness-rules catalog and its index

The emitted monorepo template MUST contain the nine `blueprint/harness-rules/*.md` topic files and
`blueprint/harness-rules-index.json`. Without the index the shipped hooks load but govern nothing, and
the `docs/harness-rules/INDEX.md` the template already emitted links to files that do not exist. The
ten rules are framework constraints, not any consumer's business invariants.

#### Scenario: Catalog files present in the emitted template

- **WHEN** `packages/cli/src/templates/monorepo/blueprint/harness-rules/` is inspected
- **THEN** it contains `barrels.md`, `bridges.md`, `dev-modes.md`, `generated-code.md`,
  `module-graph.md`, `modules.md`, `ports-adapters.md`, `protocol-flows.md` and `types-acl.md`

#### Scenario: Machine index present and complete

- **WHEN** `packages/cli/src/templates/monorepo/blueprint/harness-rules-index.json` is read
- **THEN** its `byId` map contains the ten active rules of the source catalog, and its `byPath` array
  preserves the path patterns the hooks look rules up by

#### Scenario: The emitted human index no longer dangles

- **WHEN** the `../../blueprint/harness-rules/*.md` links in the emitted `docs/harness-rules/INDEX.md`
  are resolved against the template tree
- **THEN** every link resolves to a file that exists inside the template

### Requirement: The emitted harness index carries a normalized generation timestamp

The `generatedAt` field of the emitted `blueprint/harness-rules-index.json` MUST be rewritten to the
fixed sentinel at copy time, as the `- Generado:` line of the emitted `docs/harness-rules/INDEX.md` is.
The source value is wall-clock (stamped by `pnpm hr:generate`) and the drift check compares whole
directories rather than lines, so an unrelated `hr:generate` run would otherwise report drift on an
untouched mirror.

#### Scenario: Sentinel value in the emitted index

- **WHEN** the `generatedAt` field of the emitted harness index is read
- **THEN** its value is `1970-01-01T00:00:00.000Z`, the same sentinel the emitted harness `INDEX.md`
  carries

#### Scenario: Two consecutive packager runs are byte-identical

- **WHEN** the packager runs twice in a row over the same source tree with no semantic change
- **THEN** the emitted harness index is byte-identical across both runs

### Requirement: The emitted package.json retains the harness scripts

The emitted `package.json` MUST retain `hr:generate`, `hr:validate`, `hr:check`, `hr:lint-barrels` and
`test:catalog`. Those five scripts are deleted today only because the subtrees they point at were
never copied.

#### Scenario: Harness scripts survive the delete-list

- **WHEN** the `scripts` block of the emitted `package.json` is read
- **THEN** all five keys are present and each references a path that exists inside the template

### Requirement: The emitted pre-commit hook keeps the harness blocks

The emitted `.husky/pre-commit` MUST keep both the `run_catalog 'harness-rules'` block and the
barrel-lint block. Both are stripped today because they invoked scripts the template did not ship;
with the runtime and the catalog present they are executable in a scaffolded app.

#### Scenario: Harness catalog block present

- **WHEN** the emitted `.husky/pre-commit` is read
- **THEN** it contains the `run_catalog 'harness-rules'` call with its `hr:generate` and `hr:validate`
  arguments

#### Scenario: Barrel-lint block present

- **WHEN** that same file is read
- **THEN** it contains the block that invokes `hr:lint-barrels` over the staged `.ts` files

#### Scenario: Business-rules block unaffected

- **WHEN** that same file is read
- **THEN** the `run_catalog 'business-rules'` block is still present and unchanged

### Requirement: The emitted package.json declares every dependency its copied scripts import

The emitted `package.json` MUST declare `fast-glob` alongside `ajv`, `ajv-formats` and `gray-matter`.
Those four are the external dependencies the copied `scripts/` tree imports. `fast-glob` is stripped
today even though `scripts/business-rules/**` already ships and already imports it, resolving only by
accident through hoisting.

#### Scenario: fast-glob declared

- **WHEN** the `devDependencies` of the emitted `package.json` are read
- **THEN** `fast-glob` is declared

#### Scenario: Packager-only dependencies still stripped

- **WHEN** those same `devDependencies` are read
- **THEN** `fs-extra` and `ts-morph` are still absent, because only the packager uses them and the
  packager does not travel

### Requirement: Every relative module import in an emitted code asset resolves inside the template

The packager's test suite MUST fail when a relative module specifier in an emitted code asset does not
resolve to a file inside the template tree. The scanned surface is every emitted `.claude/**` and
`scripts/**` TypeScript or JavaScript file, and the retained specifiers are every RELATIVE one — not
only those whose text contains `scripts/`. This is the third surface of the invariant the suite
already enforces for script commands and for `pnpm <script>` references: it is derived from the
emitted tree, never from a hand-maintained list, so a future asset pointing at an uncopied path fails
on its own.

The breadth is not speculative. The business-rules CLIs shipped for months importing
`'../_catalog-runtime'` — relative, uncopied, and with no literal `scripts/` in the specifier — so a
guard scoped to `.claude/**` with a `scripts/` substring filter would have certified that defect as
safe.

#### Scenario: Guard resolves every emitted relative import

- **WHEN** the packager suite runs against the emitted template
- **THEN** every relative specifier in the emitted `.claude/**` and `scripts/**` code assets resolves
  to a file that exists inside the template

#### Scenario: Every import form is covered

- **WHEN** an emitted asset uses `from '…'`, a side-effect `import '…'`, a dynamic or type-position
  `import('…')`, a `require('…')`, or a re-export `export * from '…'`
- **THEN** the guard extracts the specifier from all of them

#### Scenario: Specifiers inside comments are ignored

- **WHEN** a relative specifier appears only inside a line or block comment, including a comment
  nested inside a multi-line import statement
- **THEN** the guard ignores the commented specifier and still extracts the statement's real one

#### Scenario: Resolution honors the styles the emitted tree uses

- **WHEN** an emitted asset imports `'…/lint-barrels.js'` backed by `lint-barrels.ts`, an
  extensionless `'../_catalog-runtime/parse'`, or a directory `'../_catalog-runtime'` backed by an
  `index.ts`
- **THEN** the guard treats all three as resolved, and resolution always lands on a file — a
  directory with no index file does NOT count as resolved

#### Scenario: Guard fails on an uncopied import

- **WHEN** an emitted asset imports from a subtree the allow-list does not copy
- **THEN** the packager suite fails, naming the offending file and specifier

#### Scenario: Guard cannot pass vacuously

- **WHEN** the extractor stops matching, whether through a refactor or a well-meant simplification
- **THEN** the suite FAILS rather than silently registering fewer cases, because the extraction is
  asserted to be non-empty overall and non-empty for named anchor assets

#### Scenario: Test files are excluded because they are executed instead

- **WHEN** the scanned surface is assembled
- **THEN** `**/*.test.*` files are excluded, since their fixtures embed synthetic source that no
  textual scanner can distinguish from real imports, and the emitted `test:hooks`/`test:catalog`
  scripts run them — a module that fails to load fails the suite outright

### Requirement: Every shipped test file has a runner that runs it

The emitted `test:catalog` script MUST cover every copied catalog subtree that ships tests —
`scripts/_catalog-runtime/`, `scripts/harness-rules/` and `scripts/business-rules/` — so no shipped test
file is distributed without a runner. Shipping a test nobody runs is the same defect this change fixes,
one level down: an asset that looks like a safety net while being inert.

#### Scenario: The harness-rules suite runs

- **WHEN** `pnpm test:catalog` runs in this repository or in a scaffolded app
- **THEN** it executes the test files of `scripts/_catalog-runtime/` AND of `scripts/harness-rules/`

#### Scenario: The business-rules suite runs

- **WHEN** `pnpm test:catalog` runs in this repository or in a scaffolded app
- **THEN** it also executes the test files of `scripts/business-rules/`

#### Scenario: Each copied subtree ships its own tests

- **WHEN** the emitted `scripts/_catalog-runtime/`, `scripts/harness-rules/` and
  `scripts/business-rules/` are inspected
- **THEN** each contains at least one `*.test.*` file

### Requirement: The emitted hooks execute in a scaffolded app

The four hooks registered in the emitted `.claude/settings.json` MUST load their imports without
error in a scaffolded app: `inject-prompt-context.ts`, `architecture-checkpoint.ts`,
`harness-rules-content-guard.ts` and `lint-barrels.ts`. The `harness-rules-catalog` capability already
specifies clean degradation when the index is absent; this requirement covers the level below it,
where the import never got far enough to evaluate that.

#### Scenario: Hooks resolve their runtime imports

- **WHEN** each of the four hooks is executed with `tsx` inside a freshly scaffolded app
- **THEN** none of them fails with a module-not-found error

#### Scenario: Harness rules are injected at prompt time

- **WHEN** `inject-prompt-context.ts` runs in that scaffold with the harness index present
- **THEN** it does not emit the missing-index notice and can select active rules by `byPath`

### Requirement: The distributed template carries no business-rules index

The emitted monorepo template MUST NOT contain `blueprint/business-rules-index.json` nor
`docs/business-rules/INDEX.md`. Both are derived from the `blueprint/*/business-rules/*.md` files on
disk, and the template ships none of those files, so an index copied from this repository would
describe bounded contexts the project does not have. Keeping them out of the template also keeps them
out of `aurora/scaffold`, so `catalyst upgrade` never merges them. The rest of the business-rules
tooling keeps shipping: `scripts/business-rules/`, the `br:*` scripts, the `run_catalog
'business-rules'` pre-commit block, and `docs/business-rules/_schema.json`, `README.md`,
`ARCHITECTURE.md` and `MIGRATION.md`.

#### Scenario: Neither index file is emitted

- **WHEN** the packager finishes and `packages/cli/src/templates/monorepo/` is inspected
- **THEN** neither `blueprint/business-rules-index.json` nor `docs/business-rules/INDEX.md` exists

#### Scenario: The rest of the business-rules documentation still ships

- **WHEN** `packages/cli/src/templates/monorepo/docs/business-rules/` is inspected
- **THEN** it contains `_schema.json`, `README.md`, `ARCHITECTURE.md` and `MIGRATION.md`

### Requirement: `catalyst new` SHALL generate the project's business-rules index after the install

`catalyst new <app>` MUST run `pnpm br:generate` at the project root after `pnpm install` has
finished, because the script runs through `tsx`, which the install provides. The generated
`blueprint/business-rules-index.json` and `docs/business-rules/INDEX.md` are install-time artifacts: they
exist in the working tree of `main` and are not part of the `aurora/scaffold` commit. A project with no
rule files gets an empty but valid index, so the catalog scripts that require an index find one from
the first moment.

#### Scenario: A new project has its own empty index

- **WHEN** `catalyst new <app>` finishes
- **THEN** `<app>/blueprint/business-rules-index.json` exists and reports `totalRules` `0`
- **AND** `<app>/docs/business-rules/INDEX.md` exists

#### Scenario: The index stays out of the scaffold commit

- **WHEN** the files of the `aurora/scaffold` commit of a new project are listed
- **THEN** neither `blueprint/business-rules-index.json` nor `docs/business-rules/INDEX.md` is among them

#### Scenario: The catalog scripts find an index in a new project

- **WHEN** `pnpm br:check` runs in a project just created by `catalyst new`
- **THEN** it does not fail with the missing-index message

### Requirement: The distributed template ships the OpenSpec workflow skills as regular files

The emitted monorepo template MUST contain `.claude/skills/openspec-{apply-change,archive-change,explore,propose,sync-specs}/SKILL.md` as regular files, even though in the source repository `.claude/skills/openspec-*` are directory symlinks into `.agents/skills/`. The template MUST NOT contain a symlink there nor an `.agents/` directory, so a scaffolded project gets working skills with no dangling link.

#### Scenario: Workflow skills arrive as regular files

- **WHEN** the packager finishes and `packages/cli/src/templates/monorepo/.claude/skills/openspec-*/` is inspected
- **THEN** each of the five directories is a real directory holding a regular `SKILL.md` whose content equals the source skill

#### Scenario: No symlink and no .agents in the template

- **WHEN** the emitted template is searched for symbolic links and for an `.agents/` directory
- **THEN** neither is found

#### Scenario: The packager suite stays green

- **WHEN** `pnpm test:packager` runs after the OpenSpec update
- **THEN** it passes

### Requirement: The distributed template ships the graph workflow and an empty team roster

The emitted monorepo template MUST contain the graph workflow under `.github/workflows/` with the same
content as this repository's, and a `.backlog/team.yaml` whose `developers` list is empty. The roster
of this repository MUST NOT be copied, since its developers are not the new project's. Both files are
part of the `aurora/scaffold` commit.

#### Scenario: The template carries the graph workflow

- **WHEN** the packager finishes and `packages/cli/src/templates/monorepo/` is inspected
- **THEN** it holds the graph workflow, byte-equal to the repository's own copy

#### Scenario: The template roster is empty

- **WHEN** the template's `.backlog/team.yaml` is read
- **THEN** its `developers` list is empty and no name or email of this repository appears in it

#### Scenario: The drift check runs when the workflow changes

- **WHEN** a pull request changes only the graph workflow
- **THEN** `cli-template-drift-check.yml` runs, since its `paths:` filter lists the workflow

### Requirement: `catalyst new` SHALL create the graph-holder task after the install

`catalyst new <app>` MUST create, after `pnpm install` has finished, one board task labelled
`board:graph` and `mode:supervised` with no test command, then fill its description with
`pnpm backlog:graph --write`. The task lands in the working tree of `main`, outside the
`aurora/scaffold` commit. A failure of either step MUST fail `catalyst new` with the command's
message.

#### Scenario: A new project has one graph holder

- **WHEN** `catalyst new <app>` finishes
- **THEN** exactly one task of `<app>`'s board carries `board:graph`, and its description starts with
  the view's header

#### Scenario: The holder stays out of the scaffold commit

- **WHEN** the files of the `aurora/scaffold` commit of a new project are listed
- **THEN** no file under `.backlog/tasks/` is among them

#### Scenario: A missing board CLI fails the command visibly

- **WHEN** `catalyst new <app>` runs on a machine with no `backlog` binary on the `PATH`
- **THEN** it fails naming the command that could not run, instead of finishing without a holder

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
