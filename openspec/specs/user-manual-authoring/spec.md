# user-manual-authoring Specification

## Purpose
Gives the team a repeatable way to write and maintain the user manual of each bounded context from
the PRDs, tasks, business rules and code, at the first release and at every later release.

## Requirements

### Requirement: An evidence dossier is built per bounded context and module

A script SHALL build, for one bounded context, an evidence dossier grouped by module. With no
previous release, the dossier SHALL hold the sources of the module: the PRDs its tasks reference in
their `documentation` field, the tasks labelled `bc:<bc>`, its active business rules and its code paths.
With two releases `vA` and `vB`, the dossier SHALL hold only what changed between them: the files
added, changed or removed under the paths of the bounded context (`cliter/<bc>`, its backend folder,
its frontend folder), the business rules added, changed or derogated in that range, the `Done` tasks
labelled `bc:<bc>` whose branch (`task/T-nn`) was merged in that range, and the PRDs those tasks
reference. In both cases the dossier SHALL also hold the processes of the bounded context catalog
(`cliter/<bc>/processes.yaml`): all of them with no previous release, and those added, changed or
retired in the range with two releases. The script SHALL be
deterministic: the same repository state and arguments SHALL produce the same dossier.

#### Scenario: A release range limits the dossier

- **WHEN** the script runs for `tools` between `v1.0.0` and `v1.1.0`
- **THEN** the dossier lists only files of `tools` paths changed between those tags
- **AND** only tasks labelled `bc:tools` whose `task/T-nn` branch was merged between those tags

#### Scenario: A PRD is reached through the task, not through a folder

- **WHEN** a task labelled `bc:automation` references a PRD of `.backlog/docs/` in its
  `documentation` field
- **THEN** the dossier of `automation` lists that PRD, whatever folder of `.backlog/docs/` holds it

#### Scenario: A bounded context without changes has an empty dossier

- **WHEN** no file of a bounded context changed between two releases and no task of it was completed
- **THEN** the dossier of that bounded context is empty

#### Scenario: The processes of the bounded context reach the dossier

- **WHEN** the script runs for `iam` with no previous release and `cliter/iam/processes.yaml` declares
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

### Requirement: The authoring runs in four stages

The authoring mechanism SHALL offer four stages: aligning each PRD with what was built (first
release), writing the manual of a bounded context (first release), keeping a release log per bounded
context, and updating the manual at every later release (adding, changing or removing content and
appending the release log entry). Each stage SHALL process one module per sub-agent, with that
module's dossier as its input, and SHALL leave its output as file changes for a person to review in
a pull request.

#### Scenario: The PRD is aligned before the first manual

- **WHEN** the PRD reconciliation stage runs on a PRD
- **THEN** it proposes edits that mark what was built, what changed and what was not built
- **AND** it changes no manual file

#### Scenario: A later release updates the manual and the log together

- **WHEN** the release stage runs for `v1.1.0`
- **THEN** each changed bounded context has its manual updated and one new entry for `v1.1.0` in its
  release log
- **AND** a bounded context with an empty dossier gets no entry

### Requirement: The release log has one format for every bounded context

Each bounded context SHALL keep its release log at `cliter/<bc>/manual/<lang>/releases.md`. Every
release log SHALL use the same structure: one entry per application release, newest first, headed by
the version and the date, with new features, changes and removals described as user-visible
behavior. The manual SHALL render every release log the same way.

#### Scenario: Two bounded contexts share the format

- **WHEN** the release logs of `iam` and `tools` are compiled
- **THEN** both entries for `v1.1.0` have the same headings and order

### Requirement: Each repository versions its manual on its own line

In aurora-catalyst, the manual of a package SHALL describe the current state of the package and SHALL
carry no release log; the version of `@aurorajs.dev/catalyst-cli` that ships it identifies it. In an
installed project, the release log SHALL use the application version that the project's release
script tags (`vX.Y.Z`), which is the version the user sees in the application. Because
aurora-catalyst keeps no release log, a package sidecar never carries one and never overwrites the
project's history.

#### Scenario: The release log uses the version the user sees

- **WHEN** the project releases `v1.1.0` and the release stage runs
- **THEN** the release log entries are headed `v1.1.0`
- **AND** the application shows `v1.1.0` to the user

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
manual folder SHALL be reported, not failed. The process coverage check of the first manual and of each
release SHALL be this compile result, listing the processes with no section.

#### Scenario: An active process without its section

- **WHEN** `grant-access` is `active` and `cliter/iam/manual/en/` has no section with its marker
- **THEN** the compile fails naming `iam.grant-access` and the language `en`

#### Scenario: A marker for a planned process

- **WHEN** a chapter carries `<!-- process: approve-order -->` and that process is `planned`
- **THEN** the compile fails naming the chapter and the process
