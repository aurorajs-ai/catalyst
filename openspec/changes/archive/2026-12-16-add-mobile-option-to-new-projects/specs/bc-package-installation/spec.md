# Spec Delta

## ADDED Requirements

### Requirement: The lockfile SHALL declare the mobile application of a project
The lockfile MAY hold a `mobile` field with exactly two values: `id`, the application identifier, and `name`, the application name. Without the field the project has no mobile application. A `mobile` value with a missing, invalid or unknown entry SHALL be rejected naming the field.

#### Scenario: A lockfile without the field
- **WHEN** the lockfile holds no `mobile` field
- **THEN** every command that reads it treats the project as having no mobile application

#### Scenario: A malformed mobile value
- **WHEN** the lockfile holds `mobile: true`
- **THEN** every command that reads the lockfile fails naming `aurora.lock.yaml` and `mobile`, and nothing changes

#### Scenario: The field survives a rewrite
- **WHEN** the lockfile declares the mobile application and `catalyst add reporting` renders it
- **THEN** the rewritten lockfile declares the same identifier and name

### Requirement: Every render SHALL carry the declared mobile application
Every render of `catalyst add`, `catalyst upgrade` and `catalyst pipeline` SHALL include the mobile application when the lockfile declares it, with the declared identifier and name, and SHALL include no mobile file otherwise. The CLI SHALL decide this only from the lockfile, never from the files present in the project.

#### Scenario: Upgrade of a project with mobile
- **WHEN** the lockfile declares the mobile application and `catalyst upgrade` runs with a CLI whose mobile template changed
- **THEN** the project receives the change in `mobile/`, and its identifier and name do not change

#### Scenario: Upgrade of a project without mobile
- **WHEN** the lockfile has no `mobile` field and `catalyst upgrade` runs
- **THEN** the project receives no mobile file, script or skill

#### Scenario: Adding a package keeps the mobile application
- **WHEN** the lockfile declares the mobile application and `catalyst add reporting` merges without conflict
- **THEN** `mobile/` is unchanged

#### Scenario: A present folder does not declare the application
- **WHEN** the project commits its own `mobile/` folder but its lockfile has no `mobile` field
- **THEN** the rendering holds no mobile file and the merge leaves that folder untouched
