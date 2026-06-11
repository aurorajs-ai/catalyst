## ADDED Requirements

### Requirement: Atomic OAuth deprovisioning on app deletion

Deleting a `HubApp` SHALL deprovision its `o-auth` identity in a single all-or-nothing Sequelize
transaction that wraps: the `HubApp` deletion, the HARD deletion of the linked `OAuthApplication`, the
HARD deletion of its `OAuthClient`(s), the HARD deletion of the `OAuthApplicationClient` pivot row(s),
and the revocation (HARD deletion) of every REFRESH token belonging to those clients. If ANY write
fails, the entire deletion SHALL roll back, leaving the `HubApp` and all `o-auth` records intact. There
SHALL be no partial / pending deprovisioning state. The transaction originates in the HUB delete
handler and travels into `o-auth` through the cross-BC provisioning port's `deprovision` method (the
port accepts the transaction context; `o-auth` repositories honor `repositoryOptions.transaction`).
Cross-BC wiring stays in `@bridges/` per HR-BRIDGES-001.

#### Scenario: Deletion deprovisions the full OAuth identity

- **WHEN** an operator deletes a registered `HubApp` whose `applicationId` links a provisioned
  `OAuthApplication` with one `OAuthClient` and a pivot row
- **THEN** the system commits one transaction that deletes the `HubApp`, hard-deletes the
  `OAuthApplication`, its `OAuthClient`, and the `OAuthApplicationClient` pivot row
- **AND** the `OAuthApplication`, `OAuthClient`, and pivot rows no longer exist physically in the
  database

#### Scenario: A deprovisioning write fails — full rollback

- **WHEN** any delete within the deprovisioning cascade fails
- **THEN** the transaction rolls back and the `HubApp` is NOT deleted
- **AND** the `OAuthApplication`, `OAuthClient`, pivot, and refresh-token rows all remain intact
- **AND** the operator receives an error, not a half-deprovisioned app

#### Scenario: No pending state on failure

- **WHEN** deprovisioning fails for any reason
- **THEN** the system does NOT leave the `HubApp` deleted with surviving OAuth records, nor a
  "pending deprovision" / "retry" marker — deletion is atomic, all-or-nothing

#### Scenario: Deleting an app that never had clients

- **WHEN** an operator deletes a `HubApp` whose `OAuthApplication` has no `OAuthClient` and no pivot
  rows
- **THEN** the transaction deletes the `HubApp` and hard-deletes the `OAuthApplication`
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
