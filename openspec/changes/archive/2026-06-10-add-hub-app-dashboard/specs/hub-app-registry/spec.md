## ADDED Requirements

### Requirement: HubApp registry module generated from schema

The system SHALL generate the `hub/app` CRUD module from `cliter/hub/app.aurora.yaml` via the
catalyst CLI, producing the backend `@api/hub` and `@app/hub` layers and the frontend list/detail
module, WITHOUT modifying the authored schema.

#### Scenario: Module generated from the authored schema

- **WHEN** `catalyst generate back module --name=hub/app` and `catalyst generate front module --name=hub/app` are run
- **THEN** the backend `@api/hub/**`, `@app/hub/**`, and the frontend `bounded-contexts/hub/app/**` files are emitted carrying the `@aurora-catalyst-generated` header
- **AND** `cliter/hub/app.aurora.yaml` remains byte-for-byte unchanged

#### Scenario: HubModule registered in the application

- **WHEN** the generated `HubModule` is registered in `backend/src/app.module.ts`
- **THEN** the backend boots with the `hub` bounded context wired into the NestJS DI container

### Requirement: Register a satellite application

The system SHALL allow creating a `HubApp` record capturing the satellite application's metadata
(`code`, `name`, `url`, optional `description`, `icon`, `color`, `sort`, and `isActive`).

#### Scenario: Create a HubApp with valid metadata

- **WHEN** a client submits a create request with a unique `code`, a `name`, and a `url`
- **THEN** the system persists a new `HubApp` with `isActive` defaulting to `true` and a generated `id` and `createdAt`

#### Scenario: Reject a duplicate code

- **WHEN** a client submits a create request with a `code` that already exists on a non-deleted `HubApp`
- **THEN** the system rejects the request because `code` carries a unique index

### Requirement: Query registered applications

The system SHALL expose paginate, get-collection, and find-by-id operations over `HubApp`, excluding
the operations declared in `excludedOperations` (count, createBatch, delete, getRaw, max, min, sum,
update, updateAndIncrement, upsert).

#### Scenario: Paginate registered applications

- **WHEN** a client requests the paginated collection of apps
- **THEN** the system returns the page rows together with the total and filtered counts

#### Scenario: Find an application by id

- **WHEN** a client requests a `HubApp` by its `id`
- **THEN** the system returns that app's metadata, or null when no active record matches

### Requirement: Soft-delete a registered application

The system SHALL remove a `HubApp` via soft delete, setting `deletedAt` and preserving the record for
historical tracking rather than physically deleting the row.

#### Scenario: Soft-delete preserves history

- **WHEN** a client deletes a `HubApp` by its `id`
- **THEN** the system sets `deletedAt` and the app no longer appears in active queries while the row is preserved
