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
(`code`, `name`, `url`, optional `description`, `icon`, `color`, `sort`, and `isActive`) AND a
required `redirectUri`. Registration is no longer pure metadata: it SHALL atomically provision the
app's `o-auth` identity (an `OAuthApplication`, an `AUTHORIZATION_CODE` `OAuthClient`, and the
`OAuthApplicationClient` pivot) in the same transaction as the `HubApp` write, link it through the new
one-to-one `applicationId`, generate the application secret backend-side, and return the one-time
credential bundle in the create response. The atomicity, single-owner, secret-once, empty-scopes, and
`redirectUri`-validation behaviors are specified in the `hub-oauth-provisioning` capability; cross-BC
wiring stays in `@bridges/` per HR-BRIDGES-001.

#### Scenario: Create a HubApp with valid metadata

- **WHEN** a client submits a create request with a unique `code`, a `name`, a `url`, and a valid
  absolute `http(s)` `redirectUri`
- **THEN** the system persists a new `HubApp` with `isActive` defaulting to `true`, a generated `id`
  and `createdAt`, and the `applicationId` linking its provisioned `OAuthApplication`

#### Scenario: Reject a duplicate code

- **WHEN** a client submits a create request with a `code` that already exists on a non-deleted
  `HubApp`
- **THEN** the system rejects the request because `code` carries a unique index, and provisions
  nothing

#### Scenario: Registration is atomic with OAuth provisioning

- **WHEN** a client submits a valid create request
- **THEN** the `HubApp` and its `OAuthApplication` + `OAuthClient` + pivot are committed together in
  one transaction (see `hub-oauth-provisioning`)
- **AND** a failure in any of those writes rolls back the whole registration with no orphan records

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
