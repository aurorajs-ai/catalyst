# sdd-workflow-integration Specification

## Purpose

Defines how the harness wires the OpenSpec workflow: which entry points it tells people and agents to use, where post-archive follow-ups are declared, and where their outcome is recorded.

## Requirements

### Requirement: The harness names the OpenSpec workflow by its skills

Every live harness file — CLAUDE.md files, skills, commands, hooks, scripts with their tests and fixtures, `openspec/config.yaml`, project docs and the distributed scaffold template — SHALL name the OpenSpec workflow by its skills (`/openspec-propose`, `/openspec-explore`, `/openspec-apply-change`, `/openspec-archive-change`, `/openspec-sync-specs`) and MUST NOT name a `/opsx:*` command, which OpenSpec 2.0 no longer installs.

#### Scenario: No live file names a removed command

- **WHEN** the repository is searched for `/opsx:` and `opsx:` command references, excluding `openspec/changes/archive/`, `.backlog/` and the artifacts of other in-flight changes
- **THEN** no CLAUDE.md file, skill, command, hook, script, test fixture, `openspec/config.yaml`, `docs/` page, `README.md` or file under `packages/cli/src/templates/monorepo/` matches

#### Scenario: A dispatched worker is told the existing entry point

- **WHEN** the dispatcher builds the prompt of a `path:sdd` task whose OpenSpec change already exists
- **THEN** the prompt tells the worker to run `/openspec-apply-change <name>` and never a second `/openspec-propose`

### Requirement: Post-archive follow-ups are archive guidance, not tracked tasks

Work that can only run after a change is archived SHALL be declared in `operations.archive.guidance` of `openspec/config.yaml`. `rules.tasks` MUST NOT instruct a checkbox task for it, so `tasks.md` tracks only work completable before archive and lists such steps, if at all, as plain bullets under `## Workflow follow-up`.

#### Scenario: Archive instructions carry the follow-ups

- **WHEN** `openspec instructions archive --change <name> --json` runs in aurora-catalyst
- **THEN** its `operationGuidance` contains the business-rules promote step and the framework-documentation step

#### Scenario: Task rules schedule no post-archive checkbox

- **WHEN** `openspec instructions tasks --change <name> --json` runs
- **THEN** no entry of its `rules` instructs a task to run after archive

#### Scenario: A generated task list keeps follow-ups untracked

- **WHEN** the tasks artifact of a change that declares rule actions and touches framework paths is generated
- **THEN** `tasks.md` contains no checkbox for `/business-rules:promote` or `catalyst-docs-from-spec`, and those steps appear, if at all, as bullets under `## Workflow follow-up`

### Requirement: Business rules are promoted after archive when the proposal declares a change

The archive guidance SHALL instruct running `/business-rules:promote` after archive when the archived proposal's `## Business rules affected` section declares any rule change (`deroga`, `extiende` or `Nuevas`), and SHALL instruct recording the promoted rule ids, or `sin cambios`, in the change's Backlog task.

#### Scenario: A change that declares new rules

- **WHEN** a change whose proposal lists a rule under `Nuevas` is archived
- **THEN** the guidance tells the archiving agent to run `/business-rules:promote` and to record the resulting rule ids in the change's Backlog task

#### Scenario: A change that declares no rule change

- **WHEN** a change whose `## Business rules affected` section reads `None` is archived
- **THEN** the guidance gives no reason to run `/business-rules:promote`

### Requirement: Framework changes are documented after archive in aurora-catalyst

Only in aurora-catalyst, the archive guidance SHALL instruct documenting the archived change with the docs repository's `catalyst-docs-from-spec` skill when the change touches `packages/core-back/`, `packages/core-front/`, `packages/cli/`, `backend/src/@aurora/`, `frontend/src/@aurora/`, `.claude/`, `scripts/`, a `CLAUDE.md` or `openspec/config.yaml`, and recording `sin cambios` or the docs pull request number in the change's Backlog task.

#### Scenario: A harness change is archived

- **WHEN** a change that edits files under `.claude/` is archived in aurora-catalyst
- **THEN** the guidance tells the archiving agent to run `catalyst-docs-from-spec` and record the docs pull request number or `sin cambios` in the change's Backlog task

#### Scenario: A bounded-context change is archived

- **WHEN** a change that touches only bounded-context code is archived
- **THEN** the guidance gives no reason to run `catalyst-docs-from-spec`, because its documentation is the user manual

#### Scenario: A generated project archives a change

- **WHEN** a project scaffolded from the template, which has no sibling docs repository, archives a framework-path change
- **THEN** the guidance scopes the documentation step to aurora-catalyst, so the project does not run it
