## ADDED Requirements

### Requirement: Bootstrap seeding creates the public central application only on an empty table

The bootstrap seeder MUST act only when `o_auth_application` is empty, and then seed the central application `aurora` as a public client: `tokenEndpointAuthMethod = NONE`, no secret, one linked `OAuthClient` with `grantType = AUTHORIZATION_CODE` whose `redirect` is `{OAUTH_SIGN_IN_FRONTEND_URL}/auth/callback` (default `http://localhost:4200/auth/callback`), and the pivot between them. It MUST NOT seed, compare or reconcile any secret. A boot against a non-empty table MUST write nothing, so the seeder never fights a value an operator or a migration set.

#### Scenario: Fresh boot seeds the public central application

- **WHEN** the seeder runs against a database whose `o_auth_application` table is empty
- **THEN** it creates `aurora` with `tokenEndpointAuthMethod = NONE` and a null `secret`
- **AND** it creates one `AUTHORIZATION_CODE` client with redirect `{OAUTH_SIGN_IN_FRONTEND_URL}/auth/callback` linked to `aurora`

#### Scenario: Boot against a populated table is a no-op

- **WHEN** the seeder runs against a non-empty `o_auth_application` table
- **THEN** it performs no write of any kind

## MODIFIED Requirements

### Requirement: `OAuthApplication.secret` is stored as a bcrypt hash

The `secret` field of `OAuthApplication` is nullable: a public application (`tokenEndpointAuthMethod = NONE`) has no secret. Whenever a secret is present it MUST be persisted as a bcrypt hash, never as the plaintext value or a pre-computed hash supplied verbatim. The field is declared `type: 'password'`, `nullable: true` in `blueprint/o-auth/application.aurora.yaml`, so the platform password type handler bcrypt-hashes the value on write through any handler decorated with `@ApplySchema({ schema: OAuthApplicationFieldSchema, operation: 'create' | 'update' })`. The hashing parameters (bcrypt, cost factor) MUST match the convention already used for `IamUser.password` so the two stores stay consistent. The YAML declares no coupling between the method and the secret: a `CLIENT_SECRET_BASIC` application saved without a secret is accepted and simply fails client authentication.

#### Scenario: Secret is hashed on create

- **WHEN** an `OAuthApplication` is created through `OAuthCreateApplicationHandler` with a plaintext `secret`
- **THEN** the value persisted in `o_auth_application.secret` is a bcrypt hash, not the plaintext
- **AND** the stored value begins with a bcrypt identifier (`$2a$` / `$2b$` / `$2y$`)

#### Scenario: Secret is hashed on update

- **WHEN** an `OAuthApplication` is updated through `OAuthUpdateApplicationByIdHandler` with a new plaintext `secret`
- **THEN** the value persisted is the bcrypt hash of the new plaintext
- **AND** no plaintext secret is ever written to the column

#### Scenario: Public application is stored without a secret

- **WHEN** an `OAuthApplication` is created with `tokenEndpointAuthMethod = NONE` and no `secret`
- **THEN** the row is persisted with `secret` null

### Requirement: Client authentication verifies the secret with `bcrypt.compare`

Client (application) authentication MUST verify the presented `client_secret` against the stored bcrypt hash with `bcrypt.compare`, NOT a literal string comparison, whenever the application declares `tokenEndpointAuthMethod = CLIENT_SECRET_BASIC`. This is implemented in `oAuthAuthenticateApplication`, which reads the declared method before any comparison; a `NONE` application runs no comparison at all (`oauth-token-issuance`, "Client authentication follows the application's declared token endpoint auth method"). The not-found case, the mismatch case and a null stored secret on a `CLIENT_SECRET_BASIC` application MUST remain indistinguishable to the caller (no application-code enumeration): a dummy comparison runs whenever there is no stored hash, so timing does not betray whether the code existed. This step runs for every grant type (`authorization_code`, `refresh_token`) and for revocation.

#### Scenario: Correct secret authenticates

- **WHEN** a confidential client presents a `client_secret` whose plaintext matches the stored bcrypt hash of the resolved `OAuthApplication`
- **THEN** `bcrypt.compare(presentedPlaintext, storedHash)` returns true and authentication succeeds

#### Scenario: Wrong secret is rejected as invalid_client

- **WHEN** a client presents a `client_secret` whose plaintext does not match the stored hash
- **THEN** authentication fails with `invalid_client`

#### Scenario: Unknown application code is indistinguishable from a wrong secret

- **WHEN** a client presents a `client_id` (`code`) that matches no `OAuthApplication`
- **THEN** a dummy comparison runs, and the response is `invalid_client`, indistinguishable in error and timing from a wrong-secret case

#### Scenario: Null stored secret runs the dummy comparison

- **WHEN** a `CLIENT_SECRET_BASIC` application whose stored `secret` is null is presented with any secret
- **THEN** the dummy comparison runs and the response is `invalid_client`, never an HTTP 500

#### Scenario: Public application runs no comparison

- **WHEN** a `NONE` application is identified by `client_id` with no secret
- **THEN** no bcrypt comparison runs and authentication succeeds

## REMOVED Requirements

### Requirement: Bootstrap seeding is idempotent and never double-hashes

**Reason**: The seeder seeded and reconciled the central application's secret only because the SPA
presented it. The central application is now a public client with no secret, so there is no secret
to hash, compare or reconcile.

**Migration**: Replaced by "Bootstrap seeding creates the public central application only on an
empty table". `BOOTSTRAP_OAUTH_APP_SECRET` is no longer read.


### Requirement: Pre-existing unhashed secrets are migrated on boot

**Reason**: The only secret the seeder reconciled was the central application's, which existed so
the SPA could present it. The central application is now a public client with no secret, and the
seeder writes only into an empty table, so there is nothing left to reconcile on boot.

**Migration**: Existing databases are converted once by the data migration of this change
(`aurora` becomes `NONE` with a null secret). A satellite application keeps its bcrypt secret; a
satellite still holding a pre-hashing plaintext secret is re-registered, as before.
