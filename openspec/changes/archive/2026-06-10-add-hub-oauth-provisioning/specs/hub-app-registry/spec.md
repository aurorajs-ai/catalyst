## MODIFIED Requirements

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
