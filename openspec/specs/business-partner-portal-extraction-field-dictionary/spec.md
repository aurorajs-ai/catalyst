# business-partner-portal-extraction-field-dictionary Specification

## Purpose

Keeps a dictionary of the fields that the invoice extraction reads, header and line, each with an administrator-written context that tells a model what the field is and where it usually appears. The dictionary keeps itself aligned with the fixed fields and the active custom fields.

## Requirements

### Requirement: The dictionary is declared in the module schema

The `business-partner-portal` bounded context SHALL declare, in its Aurora YAML, an extraction field dictionary whose entries have a `scope` (`HEADER` or `LINE`), a `code`, an `origin` (`FIXED` or `CUSTOM`) and a `context` (free text, empty by default). The triple (`scope`, `origin`, `code`) SHALL be unique: the same `code` MAY appear once under each scope and origin, never twice under the same scope and origin. A `FIXED` and a `CUSTOM` entry with the same `scope` and `code` are two different fields, because a fixed value is an invoice column and a custom value lives in the custom field store.

#### Scenario: The same code under both scopes

- **WHEN** the dictionary holds the row (`HEADER`, `subtotal`) and a row (`LINE`, `subtotal`) is inserted
- **THEN** the insert succeeds

#### Scenario: The same code under FIXED and CUSTOM is allowed

- **WHEN** the dictionary holds the row (`HEADER`, `FIXED`, `invoiceDate`) and a row (`HEADER`, `CUSTOM`, `invoiceDate`) is inserted
- **THEN** the insert succeeds

#### Scenario: A duplicate (scope, origin, code) is rejected

- **WHEN** the dictionary holds the row (`HEADER`, `FIXED`, `supplierTin`) and another row (`HEADER`, `FIXED`, `supplierTin`) is inserted
- **THEN** the insert is rejected by the uniqueness of (`scope`, `origin`, `code`)

### Requirement: The fixed fields are seeded with an empty context

The system SHALL seed the fixed fields the extraction reads from the document, each with `origin` `FIXED` and an empty context, using the Aurora (persisted) field name as `code`.

The `HEADER` fixed fields SHALL be exactly: `supplierLegalName`, `supplierTin`, `supplierAddressLine1`, `supplierAddressLine2`, `supplierCity`, `supplierPostalCode`, `supplierProvince`, `supplierCountryCode`, `legalEntityTin`, `supplierInvoiceNumber`, `invoiceDate`, `dueDate`, `currencyCode`, `subtotal`, `taxAmount`, `totalAmount`.

The `LINE` fixed fields SHALL be exactly: `description`, `quantity`, `unitPrice`, `positionTotal`.

Values that the pipeline computes, resolves or sets as constants (`discountAmount`, `paidAmount`, `legalEntityId` in the header; `positionNumber`, `discountPercent`, `discountAmount`, `subtotal` in the line) SHALL NOT be seeded.

#### Scenario: First boot with an empty dictionary

- **WHEN** the application boots and the dictionary has no row
- **THEN** it holds 16 `HEADER` and 4 `LINE` rows with `origin` `FIXED`, the codes listed above and an empty context
- **AND** the rows are written atomically: either all of them or none

#### Scenario: Computed values are not seeded

- **WHEN** the fixed fields have been seeded
- **THEN** no row has `code` `discountAmount`, `paidAmount`, `legalEntityId`, `positionNumber` or `discountPercent`
- **AND** no `LINE` row has `code` `subtotal`

### Requirement: The fixed seed runs once per installation

The system SHALL seed the fixed fields only when the dictionary holds no `FIXED` row. The presence of `CUSTOM` rows SHALL NOT suppress the seed. An installation that already holds `FIXED` rows SHALL NOT be re-seeded.

#### Scenario: A CUSTOM row exists at boot

- **WHEN** the application boots and the dictionary holds only `CUSTOM` rows
- **THEN** the fixed fields are seeded

#### Scenario: FIXED rows already exist

- **WHEN** the application boots and the dictionary holds at least one `FIXED` row
- **THEN** no row is created and no existing row is modified, including its context

### Requirement: Active custom fields appear in the dictionary automatically

The system SHALL keep the `CUSTOM` rows of the dictionary equal to the active custom field definitions that apply to the invoice header or line. A definition applies to the header or the line through the entity types of its group (implements BR-TOOLS-CUSTOM-FIELD-004); its `code` SHALL be the immutable key of the definition (BR-TOOLS-CUSTOM-FIELD-001). A definition that applies to both SHALL have one row per scope. A missing row SHALL be created with `origin` `CUSTOM` and an empty context, without manual intervention.

The system SHALL reconcile at application bootstrap and after each creation, update or deletion of a custom field definition or of a custom field group. The read of the definitions SHALL go through the `@bridges/tools/custom-field` reader port, per HR-BRIDGES-002.

#### Scenario: A new active header custom field

- **WHEN** an active custom field definition with key `costCenter` is created in a group that applies to the header
- **THEN** the dictionary gains the row (`HEADER`, `costCenter`) with `origin` `CUSTOM` and an empty context

#### Scenario: A new active line custom field

- **WHEN** an active custom field definition is created in a group that applies to the line
- **THEN** the dictionary gains a `LINE` row with its key as `code`, `origin` `CUSTOM` and an empty context

#### Scenario: A definition that applies to header and line

- **WHEN** an active definition belongs to a group that applies to both the header and the line
- **THEN** the dictionary holds one `HEADER` row and one `LINE` row for its key

#### Scenario: A group change moves a definition

- **WHEN** the entity types of a group change so that its definitions apply to the line instead of the header
- **THEN** the dictionary loses the `HEADER` rows of those definitions and gains their `LINE` rows

#### Scenario: Active custom fields at bootstrap

- **WHEN** the application boots and an active custom field has no row
- **THEN** the row is created with an empty context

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

### Requirement: The reconciliation is idempotent and preserves the context

The reconciliation SHALL write nothing when the `CUSTOM` rows already match the active definitions. It SHALL NOT modify the context of an existing `CUSTOM` row whose definition is still active.

#### Scenario: Nothing to change

- **WHEN** the reconciliation runs and the `CUSTOM` rows already match the active definitions
- **THEN** no row is created, updated or deleted

#### Scenario: Context preserved

- **WHEN** an administrator has written a context on a `CUSTOM` row and the reconciliation runs again while its definition remains active
- **THEN** the row keeps its context

#### Scenario: Reconciliation failure does not affect the definition change

- **WHEN** the reconciliation triggered by a definition or group event fails
- **THEN** the failure is logged
- **AND** the operation that changed the definition or group is not affected

### Requirement: Administrators edit only the context from the panel

The admin panel SHALL let an administrator list the dictionary and edit the `context` of a field. The `scope`, `code` and `origin` of a field SHALL NOT be modifiable through the panel or the API. The panel and the API SHALL NOT offer creating or deleting a dictionary row; rows are created and deleted only by the seed and the reconciliation.

#### Scenario: Editing the context

- **WHEN** an administrator saves a new context text for a field
- **THEN** the field keeps its `scope`, `code` and `origin` and stores the new context

#### Scenario: Identity columns cannot change

- **WHEN** an update request carries a new `scope`, `code` or `origin` for an existing field
- **THEN** the request is rejected and the field is unchanged

#### Scenario: No create or delete

- **WHEN** an administrator or a client looks for a way to create or delete a dictionary row through the panel or the API
- **THEN** none is offered

### Requirement: The context of a set of fields can be looked up

The system SHALL provide a lookup that, given a scope, an origin and a set of codes, returns the context of each of those fields in that scope and origin. A code without a row SHALL be omitted from the result, without error. An empty set of codes SHALL return an empty result.

#### Scenario: Known codes

- **WHEN** the lookup is called for scope `HEADER`, origin `FIXED` and the codes `supplierTin` and `dueDate`
- **THEN** it returns the context of each of those two fields, which is empty when none has been written

#### Scenario: Unknown code

- **WHEN** the lookup is called for scope `LINE`, origin `FIXED` and the codes `description` and `doesNotExist`
- **THEN** the result contains `description` and does not contain `doesNotExist`

#### Scenario: Scope separation

- **WHEN** the lookup is called for scope `LINE` and a code that exists only under `HEADER`
- **THEN** that code is omitted from the result

#### Scenario: Origin separation

- **WHEN** the dictionary holds (`HEADER`, `FIXED`, `invoiceDate`) and (`HEADER`, `CUSTOM`, `invoiceDate`) and the lookup is called for scope `HEADER`, origin `CUSTOM` and the code `invoiceDate`
- **THEN** the result holds only the context of the `CUSTOM` row

#### Scenario: Empty input

- **WHEN** the lookup is called with an empty set of codes
- **THEN** it returns an empty result
