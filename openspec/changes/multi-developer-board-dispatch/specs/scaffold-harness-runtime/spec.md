## ADDED Requirements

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
