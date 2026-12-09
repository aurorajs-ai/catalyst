## Purpose

This capability is the administrative catalog of satellite applications registered in the HUB: the
CRUD module generated from `blueprint/hub/app.module.yaml` that lets an operator register, list, edit,
and delete the `HubApp` records driving the dashboard launcher. It owns the metadata lifecycle (code,
name, url, icon, color, sort, isActive) and the immutability rules that protect the linked OAuth
identity (`code` and `applicationId` can never be edited after creation, `redirectUri` only exists at
registration time). The actual OAuth provisioning and deprovisioning transactions that registration
and deletion trigger are specified separately in `hub-oauth-provisioning` and `hub-app-deprovisioning`,
so this capability stays scoped to the catalog itself.

## Requirements

### Requirement: HubApp registry module generated from schema

The system SHALL generate the `hub/app` CRUD module from `blueprint/hub/app.module.yaml` via the
catalyst CLI, producing the backend `@api/hub` and `@app/hub` layers and the frontend list/detail
module, WITHOUT modifying the authored schema.

#### Scenario: Module generated from the authored schema

- **WHEN** `catalyst generate back module --name=hub/app` and `catalyst generate front module --name=hub/app` are run
- **THEN** the backend `@api/hub/**`, `@app/hub/**`, and the frontend `apps/hub/app/**` files are emitted carrying the `@aurora-catalyst-generated` header
- **AND** `blueprint/hub/app.module.yaml` remains byte-for-byte unchanged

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

### Requirement: HUB app reads reject client references to the accounts relation

The HUB app read operations (get-collection, find, find-by-id, paginate) MUST reject with HTTP 403 any client-supplied statement, `query` or `constraint`, that references the `accounts` relation of `HubApp` from `where`, `order`, or `aggregation`, before any data is read. A reference is any `where` key equal to `accounts` or starting with `accounts.`, at the root or inside `and`/`or`/`not` at any nesting depth; any `order` entry whose `field` is `accounts` or starts with `accounts.`; and any `aggregation.fields[].field` or `aggregation.groupBy[]` entry with the same shape. The rejection body MUST carry `statusCode: 403`, a `message` naming the referenced path, the translation key `Errors.HubAppAccountsNotQueryable`, and `params` with the `path` and `aggregate: 'HubApp'`. Statements that do not reference `accounts` MUST reach the read unchanged. This closes the account-membership oracle over `IamAccount` and `IamUser` columns; it does not change the eager-load stripping that `BR-HUB-APP-016` and `BR-HUB-APP-003` describe.

#### Scenario: Filtering by an account column through the launchpad read

- **WHEN** a caller holding `hub.launchpad.access` requests `hubGetApps` with `query: { where: { accounts: { email: { iLike: "%@example.test" } } } }`
- **THEN** the system responds with a 403 whose `params.path` is `accounts.email` and whose translation key is `Errors.HubAppAccountsNotQueryable`
- **AND** no read is executed against the repository

#### Scenario: Multi-hop reference names the full path

- **WHEN** a caller sends `where: { accounts: { user: { name: { eq: "Jane" } } } }` to any HUB app read
- **THEN** the system responds with a 403 whose message and `params.path` name `accounts.user.name`

#### Scenario: Existence form names the relation

- **WHEN** a caller sends `where: { accounts: {} }` to any HUB app read
- **THEN** the system responds with a 403 whose `params.path` is `accounts`

#### Scenario: Reference hidden inside logical operators

- **WHEN** a caller sends `where: { or: [{ isActive: { eq: true } }, { not: { and: [{ accounts: { username: { eq: "demo" } } }] } }] }`
- **THEN** the system responds with a 403 whose `params.path` is `accounts.username`

#### Scenario: Literal dotted key in where

- **WHEN** a caller sends `where: { "accounts.email": { eq: "user@example.test" } }`
- **THEN** the system responds with a 403 whose `params.path` is `accounts.email`

#### Scenario: Sorting or aggregating through the relation

- **WHEN** a caller sends `order: [{ field: "accounts.email", dir: "asc" }]`, or `aggregation: { fields: [{ fn: "count", field: "accounts.id" }] }`, or `aggregation: { fields: [{ fn: "count", field: "id" }], groupBy: ["accounts.email"] }`
- **THEN** the system responds with a 403 naming that path, instead of failing later with a generic server error

#### Scenario: The constraint argument is checked like the query

- **WHEN** a caller sends a clean `query` together with `constraint: { where: { accounts: { email: { eq: "user@example.test" } } } }` to a HUB app read that accepts both, or that `constraint` alone to find-by-id
- **THEN** the system responds with the same 403 and no read is executed

#### Scenario: Legitimate statements are unaffected

- **WHEN** a caller sends `where: { isActive: { eq: true } }` with `order: [{ field: "name", dir: "asc" }]`, or a statement that references `application.name`
- **THEN** the read runs and the statement reaches the repository with the same `where`, `order`, `limit`, and `offset` it was sent with

### Requirement: Soft-delete a registered application

Deleting a `HubApp` SHALL no longer be a metadata-only operation. It SHALL atomically deprovision the
app's `o-auth` identity in the same Sequelize transaction as the `HubApp` deletion: hard-delete the
linked `OAuthApplication`, its `OAuthClient`(s), the `OAuthApplicationClient` pivot row(s), and revoke
(hard-delete) the application's refresh tokens, while leaving access tokens to expire. The atomicity,
rollback, refresh-vs-access semantics, single-owner ownership, and the freed-`code` / dangling-
`applicationId` consequences are specified in the `hub-app-deprovisioning` capability. Deleting an app
SHALL free its unique `code` for re-registration. Cross-BC wiring stays in `@bridges/` per
HR-BRIDGES-001.

The `HubApp` row itself is deleted via the module's existing generated delete path; the `deletedAt`
column documents the intended catalog-history semantics. (Reality note: the catalyst-generated models
are not Sequelize-`paranoid` at runtime, so the `HubApp` delete is physically a hard delete today. The
deliberate asymmetry the deprovisioning capability documents is between the operator-facing catalog row
and the security-sensitive OAuth credentials — not a claim that the `HubApp` row is preserved as a
soft-deleted record.)

#### Scenario: Deletion triggers atomic deprovisioning

- **WHEN** a client deletes a `HubApp` by its `id`
- **THEN** the system removes the `HubApp` and hard-deletes its `OAuthApplication`, `OAuthClient`(s),
  and pivot row(s), and revokes its refresh tokens, all in one transaction (see
  `hub-app-deprovisioning`)
- **AND** a failure in any of those writes rolls the whole deletion back, leaving everything intact

#### Scenario: Deletion frees the code for re-registration

- **WHEN** a `HubApp` is deleted and afterwards a new `HubApp` is registered with the same `code`
- **THEN** the new registration succeeds because the deleted app's `OAuthApplication.code` was hard-
  deleted and no longer occupies the unique `code` namespace

### Requirement: Edit a registered application

The system SHALL allow an administrator with the `hub.app.update` permission to edit the mutable metadata of a registered application (name, description, url, icon, color, sort) and to toggle its `isActive` state from the application list UI.

#### Scenario: Open the edit dialog from the list

- **WHEN** the administrator opens the row actions menu of an application and selects Edit
- **THEN** the system fetches the full record by id (`shell.fetchForEdit`) and opens the dialog in edit mode with the form pre-filled, the dialog title and submit button reflecting the edit mode

#### Scenario: Update mutable metadata

- **WHEN** the administrator changes name, description, url, icon, color or sort and submits the edit form
- **THEN** the system persists the changes via `hubUpdateAppById`, shows a success toast, closes the dialog and refreshes the list

#### Scenario: Toggle isActive from the edit dialog

- **WHEN** the administrator flips the `isActive` switch in the edit dialog and submits
- **THEN** the persisted application reflects the new `isActive` value and the list shows it after refresh

#### Scenario: Edit fetch does not expose the OAuth secret

- **WHEN** the edit dialog fetches the application record
- **THEN** the GraphQL selection uses the shared `fields` fragment, which does not select `application.secret` (implements BR-HUB-APP-003)

### Requirement: code and applicationId are immutable on update

The system MUST NOT update the `code` or `applicationId` fields of a registered application through `hubUpdateAppById`, regardless of transport (REST or GraphQL): the handler strips both fields from the payload before computing the delta, and the edit form disables the `code` control (reinforces BR-HUB-APP-006, BR-HUB-APP-009, BR-HUB-APP-012).

#### Scenario: Payload containing code and applicationId is stripped

- **WHEN** an update payload arrives containing `code` and/or `applicationId` values different from the persisted ones
- **THEN** the handler removes both fields before `Obj.diff`, the persistence layer never receives them, the remaining fields are applied, and the response returns the persisted (unchanged) `code` and `applicationId`

#### Scenario: code control disabled in edit mode

- **WHEN** the form opens in edit mode
- **THEN** the `code` control is disabled, its value is excluded from the submitted form value, and the field is visually marked as non-editable

### Requirement: redirectUri is a create-only field

The edit form MUST NOT require nor display the `redirectUri` field: it is an OAuth provisioning input that only exists at registration time and is not persisted on the HubApp record.

#### Scenario: redirectUri hidden and not validated in edit mode

- **WHEN** the form opens in edit mode
- **THEN** the `redirectUri` field is not rendered, its `required` validator is not active, and a form with valid remaining fields is submittable

#### Scenario: redirectUri still required in create mode

- **WHEN** the form opens in new mode
- **THEN** the `redirectUri` field is rendered and required, preserving the registration flow unchanged
