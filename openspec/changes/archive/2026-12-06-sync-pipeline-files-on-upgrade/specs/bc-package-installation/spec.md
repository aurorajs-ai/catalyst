## ADDED Requirements

### Requirement: The lockfile SHALL declare the pipeline set a project installed

The lockfile MAY hold a `pipeline` field whose value is `<ci-platform>/<hosting-platform>`, naming the pipeline set `catalyst pipeline` installed. Without the field the project has no pipeline set. A `pipeline` value that is not a non-empty string of exactly two non-empty segments SHALL be rejected naming the field. Any other unknown top-level field SHALL still be rejected naming it.

#### Scenario: A lockfile without the field

- **WHEN** the lockfile holds only `cliVersion` and `packages`
- **THEN** every command that reads it treats the project as having no pipeline set

#### Scenario: A malformed pipeline value

- **WHEN** the lockfile holds `pipeline: github`
- **THEN** every command that reads the lockfile fails naming `aurora.lock.yaml` and `pipeline`, and nothing changes

#### Scenario: The field survives a rewrite

- **WHEN** the lockfile holds `pipeline: github/coolify` and `catalyst add reporting` renders it
- **THEN** the rewritten lockfile still holds `pipeline: github/coolify`

### Requirement: Every render SHALL carry the declared pipeline set

Every render of `catalyst add`, `catalyst upgrade` and `catalyst pipeline` SHALL add the files of the pipeline set its lockfile declares, from the CLI it renders with, at their project paths. A render whose lockfile declares no set SHALL carry no pipeline file. The CLI SHALL decide this only from the lockfile, never from the files present in the project. A declared set the running CLI does not ship SHALL stop the command before any git write, naming the set.

#### Scenario: Adding a package keeps the pipeline files

- **WHEN** the lockfile declares `pipeline: github/coolify` and `catalyst add reporting` merges without conflict
- **THEN** the `aurora/scaffold` commit holds the five files of the `github/coolify` set and the project still holds them unchanged

#### Scenario: Present files do not declare a set

- **WHEN** the project commits `.github/workflows/deploy.yml` but its lockfile has no `pipeline` field
- **THEN** the rendering holds no pipeline file and the merge leaves `.github/workflows/deploy.yml` untouched

#### Scenario: Unknown pipeline set

- **WHEN** the lockfile declares `pipeline: gitlab/coolify` and the running CLI ships no such set
- **THEN** the command exits non-zero naming `gitlab/coolify`, and creates no commit
