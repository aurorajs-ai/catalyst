## Purpose

This capability defines what happens, transactionally, when an operator deletes a registered
`HubApp`: the complete teardown of everything that registration provisioned — the `OAuthApplication`,
its `OAuthClient`(s), the client pivot, the app's refresh tokens, and the per-app IAM permission and
bounded context — as a single all-or-nothing operation with no partial or pending state. It exists as
a capability distinct from `hub-oauth-provisioning` because deletion has its own failure modes and
ordering constraints (leaf-first removal of permission attachments before the permission and bounded
context, refresh tokens revoked while access tokens are deliberately left to expire) that deserve
independent specification. It also documents the deliberate consequence of hard-deleting the OAuth
identity: the app's `code` becomes reusable, and a surviving historical `HubApp` record may carry a
dangling `applicationId` without raising a foreign-key error.

## Requirements

### Requirement: Atomic OAuth deprovisioning on app deletion

Deleting a `HubApp` SHALL deprovision its `o-auth` identity AND remove its per-app IAM permission and
bounded context in a single all-or-nothing Sequelize transaction that wraps: the `HubApp` deletion, the
HARD deletion of the linked `OAuthApplication`, the HARD deletion of its `OAuthClient`(s), the HARD
deletion of the `OAuthApplicationClient` pivot row(s), the revocation (HARD deletion) of every REFRESH
token belonging to those clients, the removal of the dynamic IAM permission `hub.app.<code>.access` together
with all of its `permission_role` attachments, and the removal of the per-app `IamBoundedContext` row
(`name = code`). If ANY write fails, the entire deletion SHALL roll back, leaving the `HubApp`, all
`o-auth` records, the IAM permission and its attachments, and the per-app bounded context intact. There
SHALL be no partial / pending deprovisioning state. The transaction originates in the HUB delete handler
and travels into `o-auth` through the cross-BC provisioning port's `deprovision` method and into `iam`
through the cross-BC permission and bounded-context write ports (all ports accept the transaction
context; repositories honor `repositoryOptions.transaction`). Cross-BC wiring stays in `@bridges/` per
HR-BRIDGES-001. The removal SHALL delete the `permission_role` pivot rows FIRST, then the `permission`
row, then the `bounded_context` row (leaf → root, because the permission's `boundedContextId` references
the per-app bounded context), mirroring the deprovision adapter's existing leaf-first deletion
discipline. The per-app bounded-context and permission lifecycle is specified in full in the
`hub-per-app-access` capability.

#### Scenario: Deletion deprovisions the full OAuth identity and removes the per-app permission and bounded context

- **WHEN** an operator deletes a registered `HubApp` whose `applicationId` links a provisioned
  `OAuthApplication` with one `OAuthClient` and a pivot row, and which has a `hub.app.<code>.access` permission
  tied to a per-app `IamBoundedContext`
- **THEN** the system commits one transaction that deletes the `HubApp`, hard-deletes the
  `OAuthApplication`, its `OAuthClient`, the `OAuthApplicationClient` pivot row, the per-app permission
  together with its `permission_role` attachments, and the per-app `IamBoundedContext` row
- **AND** the `OAuthApplication`, `OAuthClient`, pivot, IAM permission, its `permission_role` rows, and
  the per-app `IamBoundedContext` no longer exist physically in the database

#### Scenario: A deprovisioning write fails — full rollback

- **WHEN** any delete within the deprovisioning cascade (including the per-app permission or
  bounded-context removal) fails
- **THEN** the transaction rolls back and the `HubApp` is NOT deleted
- **AND** the `OAuthApplication`, `OAuthClient`, pivot, refresh-token, IAM permission, `permission_role`,
  and per-app `IamBoundedContext` rows all remain intact
- **AND** the operator receives an error, not a half-deprovisioned app

#### Scenario: No pending state on failure

- **WHEN** deprovisioning fails for any reason
- **THEN** the system does NOT leave the `HubApp` deleted with surviving OAuth records, IAM permission,
  or per-app bounded context, nor a "pending deprovision" / "retry" marker — deletion is atomic,
  all-or-nothing

#### Scenario: Deletion order is pivot then permission then bounded context

- **WHEN** the per-app permission and bounded context are removed during deprovisioning
- **THEN** the `permission_role` rows for that permission are deleted before the `permission` row
- **AND** the `permission` row is deleted before the per-app `bounded_context` row

#### Scenario: Deleting an app that never had clients

- **WHEN** an operator deletes a `HubApp` whose `OAuthApplication` has no `OAuthClient` and no pivot rows
- **THEN** the transaction deletes the `HubApp`, hard-deletes the `OAuthApplication`, removes the per-app
  permission with its attachments, and removes the per-app `IamBoundedContext` row
- **AND** the client, pivot, and refresh-token delete steps no-op without error

### Requirement: Refresh tokens revoked, access tokens left to expire

Deprovisioning SHALL hard-delete every REFRESH token whose access token belongs to a client of the
deprovisioned application (criteria: refresh tokens whose `access_token.client_id` is in the
application's client set), removing the renewal vector immediately. Deprovisioning SHALL NOT delete the
application's ACCESS tokens; access tokens are short-lived and SHALL be left to expire naturally and be
purged later by the existing `TokenRetentionService`. The refresh-token deletion SHALL run inside the
same transaction as the rest of the deprovisioning.

#### Scenario: Refresh tokens of the app's clients are gone

- **WHEN** a `HubApp` whose client has issued refresh tokens is deleted
- **THEN** all refresh tokens linked (via access token) to that client are hard-deleted in the
  deprovisioning transaction

#### Scenario: Access tokens are untouched

- **WHEN** a `HubApp` whose client has live access tokens is deleted
- **THEN** those access token rows still exist immediately after deletion
- **AND** they are left for `TokenRetentionService` to purge on its schedule

#### Scenario: Refresh-token deletion is scoped to the app

- **WHEN** two `HubApp`s with distinct OAuth applications each have refresh tokens, and one is deleted
- **THEN** only the deleted app's refresh tokens are removed; the other app's refresh tokens remain

### Requirement: Single-owner OAuth deprovisioning

The HUB `delete-app` use case SHALL be the ONLY route that deprovisions the OAuth identity of a
satellite application. No other code path SHALL hard-delete a satellite's `OAuthApplication` +
`OAuthClient` + pivot. Deprovisioning SHALL go exclusively through the cross-BC write port's
`deprovision` method; the HUB delete handler SHALL inject only the port token and never import an
`@app/o-auth` service or repository directly (HR-BRIDGES-001). The deprovisioning logic lives in the
existing o-auth-territory adapter, the only legitimate consumer of o-auth internals (zero-leak).

#### Scenario: Deprovisioning routes through the port

- **WHEN** a `HubApp` is deleted
- **THEN** the OAuth teardown is performed by the provisioning adapter invoked through the port token
- **AND** the HUB delete handler holds no direct reference to any `@app/o-auth` service or repository

### Requirement: Deliberate delete asymmetry and freed code

The OAuth credentials of a deprovisioned application SHALL be hard-deleted (physical removal,
`force: true`), so the unique `OAuthApplication.code` is freed and the same `code` MAY be registered
again later. The `HubApp` row SHALL be deleted via its own existing delete path (catalog memory). A
`HubApp` record that survives deletion as history SHALL retain its `applicationId` even though the
referenced `OAuthApplication` no longer exists; because the link is `avoidConstraint: true` (no
physical foreign key), this SHALL NOT raise a database error, and reads that `include` the application
association SHALL return `null` for such historical rows.

#### Scenario: Code is reusable after deletion

- **WHEN** a `HubApp` with `code = "facturacion"` is deleted (deprovisioned)
- **THEN** a new `HubApp` with `code = "facturacion"` can be registered successfully afterwards

#### Scenario: Historical HubApp with dangling applicationId

- **WHEN** a deleted `HubApp` record is read and its `application` association is included
- **THEN** the read returns the `HubApp` with a `null` application association and no foreign-key error
