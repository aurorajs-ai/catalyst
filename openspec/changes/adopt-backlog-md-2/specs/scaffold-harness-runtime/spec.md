## REMOVED Requirements

### Requirement: The distributed template ships the graph workflow and an empty team roster

**Reason**: The graph workflow is removed. The roster half continues in "The distributed template ships an
empty team roster".

**Migration**: None for new projects. An existing project follows the update section of
`scripts/backlog/README.md`.

### Requirement: `catalyst new` SHALL create the graph-holder task after the install

**Reason**: Backlog.md 2 shows the dependency order itself, so a new board starts with no task.

**Migration**: None.

## ADDED Requirements

### Requirement: The distributed template ships an empty team roster

The emitted monorepo template MUST contain a `.backlog/team.yaml` whose `developers` list is empty. The
roster of this repository MUST NOT be copied, since its developers are not the new project's. The file is
part of the `aurora/scaffold` commit.

#### Scenario: The template roster is empty

- **WHEN** the template's `.backlog/team.yaml` is read
- **THEN** its `developers` list is empty and no name or email of this repository appears in it

### Requirement: `catalyst new` SHALL NOT need the board CLI

`catalyst new <app>` MUST finish on a machine with no `backlog` binary on the `PATH`, and the board of the
new project MUST start with no task.

#### Scenario: A machine without the board CLI creates a project

- **WHEN** `catalyst new <app>` runs with no `backlog` binary on the `PATH`
- **THEN** it finishes, and the new project has no file under `.backlog/tasks/`

### Requirement: The board data version belongs to a new project only

No scaffold rendering SHALL carry `backlog_data_version` in `.backlog/config.yml`, because Backlog.md takes
a board with that line as converted. When the template carries it, `catalyst new` SHALL commit it on `main`,
outside `aurora/scaffold`.

#### Scenario: An upgrade leaves the conversion to Backlog.md

- **WHEN** `catalyst upgrade` runs in a project whose board data is of Backlog.md 1.x
- **THEN** `.backlog/config.yml` gets no `backlog_data_version`, and the first command of Backlog.md 2.1
  converts the data

#### Scenario: A new project needs no conversion

- **WHEN** `catalyst new <app>` finishes from a template with `backlog_data_version`
- **THEN** `main` carries the line, `aurora/scaffold` does not, and no tracked file is modified
