## ADDED Requirements

### Requirement: A change to a process catalog is on the soft list

The soft list SHALL include every `blueprint/<bc>/processes.yaml`, so the pull request of an attempt that
changes a process catalog is marked for human review as any soft-list change. The attempt SHALL NOT be
refused or blocked for touching a process catalog.

#### Scenario: An attempt edits a process catalog

- **WHEN** a dispatched attempt changes `blueprint/tools/processes.yaml`
- **THEN** its pull request carries the human-review mark naming that file
- **AND** the attempt closes normally
