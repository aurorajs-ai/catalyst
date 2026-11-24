## MODIFIED Requirements

### Requirement: An evidence dossier is built per bounded context and module

A script SHALL build, for one bounded context, an evidence dossier grouped by module. With no
previous release, the dossier SHALL hold the sources of the module: the PRDs its tasks reference in
their `documentation` field, the tasks labelled `bc:<bc>`, its active business rules and its code paths.
With two releases `vA` and `vB`, the dossier SHALL hold only what changed between them: the files
added, changed or removed under the paths of the bounded context (`blueprint/<bc>`, its backend folder,
its frontend folder), the business rules added, changed or derogated in that range, the `Done` tasks
labelled `bc:<bc>` whose branch (`task/T-nn`) was merged in that range, and the PRDs those tasks
reference. In both cases the dossier SHALL also hold the processes of the bounded context catalog
(`blueprint/<bc>/processes.yaml`): all of them with no previous release, and those added, changed or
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

- **WHEN** the script runs for `iam` with no previous release and `blueprint/iam/processes.yaml` declares
  `grant-access`
- **THEN** the dossier lists `grant-access` with its steps, rules and status

## ADDED Requirements

### Requirement: The manual narrates every active process once per language

The section of the manual that narrates a process SHALL carry the marker `<!-- process: <id> -->` on its
own line. The manual compile SHALL fail when an `active` process of a bounded context with a manual in a
language has no marker in that language, when a process has more than one marker in one language, or
when a marker names an id that is not in the catalog or is not `active`. A bounded context with no
manual folder SHALL be reported, not failed. The process coverage check of the first manual and of each
release SHALL be this compile result, listing the processes with no section.

#### Scenario: An active process without its section

- **WHEN** `grant-access` is `active` and `blueprint/iam/manual/en/` has no section with its marker
- **THEN** the compile fails naming `iam.grant-access` and the language `en`

#### Scenario: A marker for a planned process

- **WHEN** a chapter carries `<!-- process: approve-order -->` and that process is `planned`
- **THEN** the compile fails naming the chapter and the process
