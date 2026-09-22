# custom-field-value-frontend Specification

## Purpose

Defines what the generated frontend of a `hasCustomFields` entity does with custom fields. It covers capturing values in the form and in the form embedded in a parent's grid, gating Save on validity, offering columns and filters in the list, and reaching the custom-field catalog through a framework port without importing the `tools` domain.

## Requirements

### Requirement: The generated form captures custom-field values next to the static fields

For a `hasCustomFields` module, the generated form SHALL render `<au-custom-field-capture-form>` as its own section, next to the static fields. The section's groups come from the custom-field catalog for the module's `entityType`. In edit mode it SHALL be seeded with the entity's persisted `customFieldValues`, which the detail query requests through its `relations` constraint. The Save action SHALL be enabled only when BOTH the static form and the custom-field section are valid. The create and update payloads SHALL include `customFieldValues` built from the section's submission values. A module without the flag SHALL NOT render the section or query the catalog.

#### Scenario: Create sends the captured values

- **WHEN** a user fills the static fields and a custom field in the generated create form and saves
- **THEN** the create mutation's payload carries `customFieldValues` with `{ definitionId, value }` for that field

#### Scenario: An invalid custom field blocks Save

- **WHEN** a required custom field is empty while the static form is valid
- **THEN** the Save action is disabled

#### Scenario: Edit shows the persisted values

- **WHEN** a user opens the edit form of an entity with a persisted custom-field value
- **THEN** the custom-field section shows that value

#### Scenario: Clearing a value sends null

- **WHEN** a user clears a previously persisted non-required custom field and saves
- **THEN** the update payload carries that definition with `value: null`

### Requirement: The capture component documents that an invalid custom field blocks saving

The `au-custom-field-capture-form` component's documentation SHALL state that the host gates its Save action on the section's validity, matching the backend's required and type rules. It SHALL no longer state that an invalid custom field must not block saving the host.

#### Scenario: The JSDoc matches the enforced contract

- **WHEN** a developer reads the component's `dirty` and class documentation
- **THEN** it instructs gating Save on the host form's validity AND the section's validity, and it contains no statement that an invalid custom field must not block saving

### Requirement: A child edited inside its parent's grid captures custom-field values

When a `hasCustomFields` child is edited through the embedded form used by the parent's `grid-elements-manager` widget, that embedded form SHALL render the same custom-field section. It SHALL gate its save the same way and send `customFieldValues` through the child's own create or update mutation.

#### Scenario: Saving a child from the parent's grid persists its value

- **WHEN** a user adds a child from the parent's detail grid, fills a child custom field and saves
- **THEN** the child's create mutation carries `customFieldValues` and the value is persisted for that child

### Requirement: The generated list offers custom-field columns and filters

For a `hasCustomFields` module, the generated list SHALL merge one column per active definition of the entity's catalog into its static columns. It SHALL resolve a column filter on those columns into the `customFieldValues` relation-key `where`, and include the searchable text and select definitions in the general search. All of this SHALL reuse the existing data-table infrastructure (`mergeCustomFieldColumns`, `resolveCustomFieldFilter`, `CustomFieldSearchColumn` in `usePaginatedDataTable`); no parallel list mechanism is added. Custom-field columns SHALL NOT be sortable.

#### Scenario: A definition appears as a list column

- **WHEN** the entity type has an active definition and a user opens the generated list
- **THEN** the list shows a column for that definition with each row's value

#### Scenario: Filtering a custom-field column narrows the rows

- **WHEN** a user filters the custom-field column of a SELECT definition by one option
- **THEN** the list requests a `where` that nests the definition and option predicate under `customFieldValues`, and it shows only matching rows

### Requirement: The custom-field catalog is reached through a framework port

Framework code under `frontend/src/@aurora/` SHALL NOT import the `tools` domain or any `tools` GraphQL type (HR-PORTS-001). An abstract `CustomFieldCatalogService` port with its own local types SHALL live in `@aurora/components/custom-field-capture-form/`. Its adapter, which queries groups, definitions and options for an `entityType`, SHALL live in the `tools` domain and be bound in `app/aurora.provider.ts`. Generated forms, embedded forms and lists SHALL inject the port. The application scaffold produced by the packager SHALL NOT contain the `tools` adapter binding.

#### Scenario: Generated code depends only on the port

- **WHEN** the generated form, embedded form or list of a `hasCustomFields` module of any bounded context is inspected
- **THEN** it imports the catalog port from `@aurora` and imports nothing from the `tools` domain

#### Scenario: @aurora has no tools coupling

- **WHEN** the files under `frontend/src/@aurora/components/custom-field-capture-form/` are inspected
- **THEN** none imports from `app/domains/admin/apps/tools` or any `Tools*` GraphQL type

#### Scenario: The scaffold does not bind the tools adapter

- **WHEN** the frontend application scaffold is produced by the packager
- **THEN** its `aurora.provider.ts` does not reference the `tools` catalog adapter
