# user-manual-authoring Specification

## Purpose
Gives the team a repeatable way to write and maintain the user manual of each bounded context from
the PRDs, tasks, business rules and code, and a rule for keeping each chapter current afterwards.

## Requirements

### Requirement: An evidence dossier is built per bounded context and module

A script SHALL build, for one bounded context, an evidence dossier grouped by module. The dossier
SHALL hold the sources of the module: the PRDs its tasks reference in their `documentation` field,
the tasks labelled `bc:<bc>`, its active business rules and its code paths. It SHALL also hold the
processes of the bounded context catalog (`cliter/<bc>/processes.yaml`). The script SHALL be
deterministic: the same repository state and arguments SHALL produce the same dossier.

#### Scenario: A PRD is reached through the task, not through a folder

- **WHEN** a task labelled `bc:automation` references a PRD of `.backlog/docs/` in its
  `documentation` field
- **THEN** the dossier of `automation` lists that PRD, whatever folder of `.backlog/docs/` holds it

#### Scenario: A bounded context without sources has an empty dossier

- **WHEN** no tracked file of a bounded context exists and no task is labelled with it
- **THEN** the dossier of that bounded context is empty

#### Scenario: The processes of the bounded context reach the dossier

- **WHEN** the script runs for `iam` and `cliter/iam/processes.yaml` declares
  `grant-access`
- **THEN** the dossier lists `grant-access` with its steps, rules and status

### Requirement: The manual describes user-visible behavior only

Manual content written by the authoring mechanism SHALL describe tasks, steps and visible outcomes of
the user. It SHALL NOT expose internal field names, environment variables, security parameters or
thresholds that a business rule keeps internal. A reference to another bounded context SHALL be a
link to that bounded context's manual, following the dependencies declared in `@bridges` or
`@config`.

#### Scenario: A security threshold stays out of the manual

- **WHEN** the manual of the login screen is written from BR-IAM-USER-003
- **THEN** the text says that the account is locked for a time after repeated failed attempts
- **AND** it does not state the number of attempts or the lock duration

#### Scenario: A cross-context reference is a link

- **WHEN** the manual of a module mentions a capability of another bounded context
- **THEN** the text links to that bounded context's chapter instead of repeating it

### Requirement: The authoring runs in three stages

The authoring mechanism SHALL offer three stages: aligning each PRD with what was built, writing the
first manual of a bounded context, and keeping each chapter current afterwards. The first two SHALL
process one module per sub-agent, with that module's dossier as its input, and SHALL leave their
output as file changes for a person to review in a pull request. The third SHALL have no command: the
chapter of a bounded context of the package changes in aurora-catalyst and reaches an installed
project with the package; the chapter of a project's own bounded context is edited, with AI
assistance, in the same pull request as the feature.

#### Scenario: The PRD is aligned before the first manual

- **WHEN** the PRD reconciliation stage runs on a PRD
- **THEN** it proposes edits that mark what was built, what changed and what was not built
- **AND** it changes no manual file

#### Scenario: A feature of a project's own bounded context updates its chapter

- **WHEN** a pull request changes the behavior a user sees on a screen of a project's own bounded
  context
- **THEN** the same pull request edits the chapter of that screen

### Requirement: Each repository keeps its manual current on its own line

In aurora-catalyst, the manual of a package SHALL describe the current state of the package; the
version of `@aurorajs.dev/catalyst-cli` that ships it identifies it. A package sidecar SHALL carry
only the files of the package manual and SHALL NOT overwrite any other file of the project's manual.

#### Scenario: A package manual is identified by the package version

- **WHEN** an installed project receives the manual of a package
- **THEN** the manual describes the current state of the package at the version that shipped it

### Requirement: Generic list and form behavior is written once

The behavior that every generated list and form share (search, filter, columns, export, create, edit,
delete, save) SHALL be described only in the general chapters, their general tours and their videos.
The chapter of a screen, its tour and its videos SHALL describe only what is specific to that screen:
its purpose, its fields and their values, its rules, and its own processes. A screen chapter SHALL
link to the general chapter instead of repeating a generic action.

#### Scenario: A screen chapter documents its fields, not the generic actions

- **WHEN** the authoring mechanism writes the chapter of a generated list and form screen
- **THEN** the chapter describes the fields of the form and the rules of the screen
- **AND** it links to the general chapter for searching, filtering, creating, editing and deleting

#### Scenario: A screen tour has only specific steps

- **WHEN** the authoring mechanism writes the tour of a screen whose elements are all generic
- **THEN** it writes no tour file for that screen

### Requirement: The manual narrates every active process once per language

The section of the manual that narrates a process SHALL carry the marker `<!-- process: <id> -->` on its
own line. The manual compile SHALL fail when an `active` process of a bounded context with a manual in a
language has no marker in that language, when a process has more than one marker in one language, or
when a marker names an id that is not in the catalog or is not `active`. A bounded context with no
manual folder SHALL be reported, not failed. The process coverage check of the first manual SHALL be this compile result, listing the processes with no section.

#### Scenario: An active process without its section

- **WHEN** `grant-access` is `active` and `cliter/iam/manual/en/` has no section with its marker
- **THEN** the compile fails naming `iam.grant-access` and the language `en`

#### Scenario: A marker for a planned process

- **WHEN** a chapter carries `<!-- process: approve-order -->` and that process is `planned`
- **THEN** the compile fails naming the chapter and the process
