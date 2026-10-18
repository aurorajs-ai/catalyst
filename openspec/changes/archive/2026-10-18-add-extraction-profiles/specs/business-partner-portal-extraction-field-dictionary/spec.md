## MODIFIED Requirements

### Requirement: Custom fields that stop being active leave the dictionary

The system SHALL delete the `CUSTOM` row of a definition that is no longer active for that scope, whether the definition was deactivated, deleted, or its group no longer applies to that scope. `FIXED` rows SHALL NOT be touched by the reconciliation.

Before deleting a `CUSTOM` row, the system SHALL delete every extraction configuration row that references it — global template rows, legal-entity template rows and supplier profile rows — in the same transaction as the deletion of the dictionary row, so that either all of them are deleted or none is. Configuration rows of dictionary fields that stay in the dictionary SHALL NOT be touched.

#### Scenario: A definition is deactivated

- **WHEN** an active custom field definition with a row in the dictionary is deactivated
- **THEN** its `CUSTOM` row is deleted

#### Scenario: A definition is deleted

- **WHEN** a custom field definition with a row in the dictionary is deleted
- **THEN** its `CUSTOM` row is deleted

#### Scenario: Fixed rows survive the reconciliation

- **WHEN** the reconciliation runs and no active definition matches a `FIXED` code
- **THEN** the `FIXED` rows are unchanged

#### Scenario: Configuration rows leave with their field

- **WHEN** a `CUSTOM` row that is referenced by a global row, a legal-entity row and a supplier row is deleted by the reconciliation
- **THEN** the three configuration rows are deleted in the same transaction as the dictionary row, before it

#### Scenario: Other fields keep their configuration rows

- **WHEN** the reconciliation deletes a `CUSTOM` row
- **THEN** configuration rows that reference other dictionary fields are unchanged

#### Scenario: Nothing to delete leaves configuration untouched

- **WHEN** the reconciliation runs and no `CUSTOM` row is stale
- **THEN** no configuration row is deleted
