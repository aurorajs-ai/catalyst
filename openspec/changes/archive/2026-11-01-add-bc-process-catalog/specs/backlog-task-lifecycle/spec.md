## ADDED Requirements

### Requirement: A task of a bounded context closes with a review of its living catalogs

A task labelled `bc:<bc>` SHALL be created with the acceptance criterion «Procesos y reglas de negocio de
`<bc>` revisados: procesos con `/processes:check`, reglas con `/business-rules:check` — sin cambios |
actualizados <ids>», one per `bc:` label. The criterion SHALL be ticked with its outcome before the pull
request is opened, on every path; on a dispatched attempt the existing acceptance gate SHALL refuse to
open the pull request while it is unticked.

#### Scenario: A task with two bounded contexts

- **WHEN** a task is created with the labels `bc:iam` and `bc:tools`
- **THEN** it carries one review criterion for `iam` and one for `tools`

#### Scenario: A dispatched attempt that skipped the review

- **WHEN** a dispatched attempt of a `bc:iam` task finishes with the review criterion unticked
- **THEN** the close does not open the pull request
