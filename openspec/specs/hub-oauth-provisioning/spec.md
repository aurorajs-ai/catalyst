## Purpose

This capability defines what happens, transactionally, when an operator registers a new `HubApp`: the
atomic provisioning of its complete OAuth and IAM identity — an `OAuthApplication`, an
`AUTHORIZATION_CODE` `OAuthClient`, the client pivot, a per-app IAM bounded context and permission, and
its attachment to the `Administrator` role — as seven writes committed or rolled back together,
guarded by an explicit pre-write namespace-collision check since neither the bounded-context name nor
the permission name carries a database unique index. It exists as its own capability, mirrored by
`hub-app-deprovisioning` on the deletion side, because registering a satellite application is
inseparable from giving it a working OAuth client and IAM identity on day one: the generated secret is
returned exactly once in plaintext while only its bcrypt hash is persisted, the client is born with
empty scopes for the operator to configure later, and the HUB `create-app` use case is the single,
exclusive owner of that provisioning path.

## Requirements

### Requirement: Atomic OAuth provisioning on app registration

Registering a `HubApp` SHALL provision its `o-auth` identity AND its per-app IAM bounded context and
permission in a single all-or-nothing Sequelize transaction that wraps SEVEN writes: the `HubApp`
record, an `OAuthApplication`, an `OAuthClient` with grant type `AUTHORIZATION_CODE`, the
`OAuthApplicationClient` pivot linking the two, the per-app `IamBoundedContext` (`name = code`), the
dynamic IAM permission `hub.app.<code>.access` tied to that bounded context, and the `permission_role`
attaching that permission to the bootstrap `Administrator` role. Before the bounded-context and
permission writes, the transaction SHALL run a namespace-collision guard: an explicit pre-write
existence check (via the cross-BC write ports) that throws an operator-clear error when `code` collides
with an existing bounded-context name or when `hub.app.<code>.access` collides with an existing permission name
— there is no database-level unique index on either `name`, so the guard SHALL NOT rely on a constraint
violation. If the guard throws, or if ANY of the seven writes fails, the entire registration SHALL roll
back, leaving no `HubApp`, no orphan `o-auth` records, and no orphan bounded context, permission, or
attachment. There SHALL be no partial / pending / retry state. The transaction originates in the HUB
create handler and travels into `o-auth` through the cross-BC provisioning port and into `iam` through
the cross-BC bounded-context and permission write ports (all ports accept the transaction context;
repositories honor `repositoryOptions.transaction`). Cross-BC wiring stays in `@bridges/` per
HR-BRIDGES-001. The three IAM writes extend the original four-write invariant; the per-app
bounded-context and permission lifecycle is specified in full in the `hub-per-app-access` capability.
The admin attach SHALL be best-effort-idempotent: when the `Administrator` role is absent, the attach
no-ops without failing the transaction.

#### Scenario: All seven writes succeed

- **WHEN** an operator registers a `HubApp` with a valid `code`, `name`, `url`, and `redirectUri` in an
  environment where the `Administrator` role exists and `code` collides with no existing name
- **THEN** the system commits one transaction containing the `HubApp`, an `OAuthApplication` (with
  `code` equal to `HubApp.code`), an `OAuthClient` (`AUTHORIZATION_CODE`), the `OAuthApplicationClient`
  pivot, the per-app `IamBoundedContext` (`name = code`), the IAM permission `hub.app.<code>.access` tied to
  that bounded context, and a `permission_role` attaching that permission to the `Administrator` role
- **AND** the `HubApp.applicationId` references the created `OAuthApplication`

#### Scenario: A downstream OAuth or IAM write fails — full rollback

- **WHEN** the `OAuthClient`, pivot, per-app bounded context, per-app permission, or admin attach write
  fails during provisioning
- **THEN** the transaction rolls back and no `HubApp` row is persisted
- **AND** no `OAuthApplication`, `OAuthClient`, pivot, `IamBoundedContext`, IAM permission, or
  `permission_role` row remains
- **AND** the operator receives an error, not a half-registered app

#### Scenario: Colliding code fails the whole registration

- **WHEN** an operator registers a `HubApp` whose `code` collides with an existing bounded-context name
  or whose `hub.app.<code>.access` collides with an existing permission name
- **THEN** the namespace-collision guard throws an operator-clear error and the transaction rolls back
- **AND** no `HubApp`, OAuth record, bounded context, or permission row is persisted

#### Scenario: No pending state on failure

- **WHEN** provisioning fails for any reason
- **THEN** the system does NOT persist a `HubApp` in a "pending OAuth" or "retry" state — registration
  is atomic, all-or-nothing

### Requirement: One-to-one link to OAuthApplication via applicationId

A `HubApp` SHALL carry a non-null `applicationId` that uniquely references its provisioned
`OAuthApplication` (one-to-one). The link SHALL be navigable but SHALL NOT impose a physical database
foreign key (`avoidConstraint: true`), so the `hub` and `o-auth` bounded contexts stay decoupled at
the database level. The `applicationId` SHALL carry a unique index.

#### Scenario: Link persisted and unique

- **WHEN** a `HubApp` is registered
- **THEN** its `applicationId` is set to the id of the provisioned `OAuthApplication`
- **AND** no two non-deleted `HubApp` rows share the same `applicationId`

#### Scenario: No physical foreign key

- **WHEN** the database schema for the hub apps table is inspected
- **THEN** `application_id` carries a unique index but NO foreign-key constraint to the o-auth
  applications table

### Requirement: Single-owner OAuth provisioning

The HUB `create-app` use case SHALL be the ONLY route that provisions OAuth clients for satellite
applications, and the HUB `delete-app` use case SHALL be the ONLY route that deprovisions them. No
other code path SHALL create OR hard-delete an `OAuthApplication` + `OAuthClient` + pivot triple on
behalf of a satellite app. Both provisioning and deprovisioning SHALL go exclusively through the
cross-BC write port; the HUB handlers SHALL inject only the port token and never import an
`@app/o-auth` service or repository directly (HR-BRIDGES-001). This two-directional single ownership
guarantees there is no drift between the HUB catalog and the real OAuth identities: every satellite
`OAuthApplication` is born from a HUB registration and dies from a HUB deletion. (The deprovisioning
side is specified in full in the `hub-app-deprovisioning` capability.)

#### Scenario: Provisioning routes through the port

- **WHEN** a `HubApp` is registered
- **THEN** the OAuth triple is created by the provisioning adapter invoked through the port token
- **AND** the HUB create handler holds no direct reference to any `@app/o-auth` service

#### Scenario: Deprovisioning routes through the port

- **WHEN** a `HubApp` is deleted
- **THEN** the OAuth identity is torn down by the same adapter invoked through the port token's
  `deprovision` method
- **AND** the HUB delete handler holds no direct reference to any `@app/o-auth` service or repository

#### Scenario: No second route creates or deletes satellite OAuth identities

- **WHEN** any code other than the HUB create-app / delete-app use cases attempts to create or
  hard-delete a satellite `OAuthApplication` + `OAuthClient` + pivot
- **THEN** no such route exists — the hexagonal boundary keeps `@app/hub` from importing `@app/o-auth`,
  and the adapter is the single owner of the create/delete orchestration

### Requirement: Auto-generated secret returned once

The `OAuthApplication.secret` SHALL be generated backend-side during provisioning (not supplied by the
client) and returned EXACTLY ONCE in the create response, while the PERSISTED value SHALL be the bcrypt
hash of that plaintext. The plaintext is generated before persist (`generateApplicationSecret()`: 32
random bytes as 64 hex chars) and travels into the credential bundle; the `OAuthApplication.secret`
field is `type: 'password'`, so `OAuthCreateApplicationHandler`'s `@ApplySchema` hashes it on write.
The HUB SHALL NOT expose any endpoint to re-read the secret after registration, and read masking
(`@Format`) makes the stored hash unreadable as well. The create response SHALL include the credential
bundle the satellite needs for its `.env`: the issuer URL, the application code (`client_id`), the
generated PLAINTEXT secret, and the registered redirect URI. The satellite later presents this
plaintext on its grant, and `bcrypt.compare` validates it against the stored hash (implements
BR-HUB-APP-003, reinforced).

#### Scenario: Secret generated, hashed at rest, returned once in plaintext

- **WHEN** a `HubApp` is registered successfully
- **THEN** the create response includes the generated PLAINTEXT `OAUTH_APPLICATION_SECRET` together with
  `OAUTH_ISSUER_URL`, `OAUTH_APPLICATION_CODE`, and `OAUTH_REDIRECT_URI`
- **AND** the persisted `o_auth_application.secret` is the bcrypt hash of that plaintext, not the plaintext itself

#### Scenario: Secret never retrievable again

- **WHEN** the operator later queries or views the registered app through the HUB
- **THEN** the full secret is not returned by any read operation (no read path selects it, and the password mask drops it even if eager-loaded)

#### Scenario: Satellite authenticates with the bundle plaintext

- **WHEN** the satellite presents the plaintext secret from its one-time credential bundle on a token grant
- **THEN** `bcrypt.compare(plaintext, storedHash)` succeeds and the client is authenticated

### Requirement: Client born with empty scopeOptions

The provisioned `OAuthClient` SHALL be created with EMPTY `scopeOptions`. Scope selection SHALL NOT be
part of the HUB register form; the operator configures scopes later in the `o-auth` module. The
client's `authUrl` and token lifetimes SHALL default from configuration/environment, not from form
input.

#### Scenario: No scopes selected at registration

- **WHEN** a `HubApp` is registered
- **THEN** the provisioned `OAuthClient` has empty `scopeOptions`
- **AND** the register form exposes no scope-selection control

### Requirement: redirectUri sets the value validated by o-auth rules

Registration SHALL require a `redirectUri` and SHALL persist it as the provisioned `OAuthClient`'s
`redirect`. This is the value validated at runtime by `BR-OAUTH-AUTHCODE-005` (exact-match,
absolute-`http(s)`, no fragment, anti open-redirect in `/authorize`) and used as the same-origin
baseline by `BR-OAUTH-HUBSESSION-002`. H1 only WRITES this value; it does not alter either rule's
validation. The HUB SHALL validate that `redirectUri` is a syntactically absolute `http(s)` URL before
persisting.

#### Scenario: redirectUri persisted to the client redirect

- **WHEN** a `HubApp` is registered with `redirectUri = https://facturacion.com/auth/callback`
- **THEN** the provisioned `OAuthClient.redirect` equals that exact value (implements the value read by
  BR-OAUTH-AUTHCODE-005 and BR-OAUTH-HUBSESSION-002)

#### Scenario: Reject a non-absolute redirectUri

- **WHEN** a `HubApp` is registered with a `redirectUri` that is not an absolute `http(s)` URL
- **THEN** the system rejects the request and provisions nothing
