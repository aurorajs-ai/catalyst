# oauth-application-secret-hashing Specification

## Purpose
Defines the storage, write-time hashing, read-time masking, and verification contract for `OAuthApplication.secret`. After this capability the secret is bcrypt-hashed at rest, masked on every read path, and verified with `bcrypt.compare` on every grant. Seeding is idempotent (no double-hash on reboot) and a migration path is documented for pre-existing plaintext rows.

## Requirements

### Requirement: `OAuthApplication.secret` is stored as a bcrypt hash

The `secret` field of `OAuthApplication` is nullable: a public application (`tokenEndpointAuthMethod = NONE`) has no secret. Whenever a secret is present it MUST be persisted as a bcrypt hash, never as the plaintext value or a pre-computed hash supplied verbatim. The field is declared `type: 'password'`, `nullable: true` in `blueprint/o-auth/application.module.yaml`, so the platform password type handler bcrypt-hashes the value on write through any handler decorated with `@ApplySchema({ schema: OAuthApplicationFieldSchema, operation: 'create' | 'update' })`. The hashing parameters (bcrypt, cost factor) MUST match the convention already used for `IamUser.password` so the two stores stay consistent. The YAML declares no coupling between the method and the secret: a `CLIENT_SECRET_BASIC` application saved without a secret is accepted and simply fails client authentication.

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

### Requirement: `OAuthApplication.secret` is masked on every read path

No read path SHALL return the `secret` value. With `type: 'password'`, the `@Format(OAuthApplicationFieldSchema)` decorator on every read handler masks `secret` to `undefined`, so it is dropped from JSON serialization. This applies to the o-auth admin read paths (find, find-by-id, get, paginate) and to any relation that eager-loads an `OAuthApplication`.

#### Scenario: Admin read does not return the secret

- **WHEN** an `OAuthApplication` is read through any o-auth find / find-by-id / get / paginate handler
- **THEN** the returned object has `secret === undefined`
- **AND** the serialized response carries no `secret` field

#### Scenario: Eager-loaded relation does not leak the secret

- **WHEN** an aggregate is read with an `include` that eager-loads `OAuthApplication`
- **THEN** the nested application object carries no readable `secret` (the schema pipeline recurses through the `relation` entry and applies the password mask)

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

### Requirement: Admin update must not overwrite the secret with the masked placeholder

Because the secret is masked to `undefined` on read, an admin form that re-submits a previously-read application MUST NOT write back the masked/empty secret. The update path MUST omit `secret` from the write when the field was not deliberately changed, mirroring how `IamUser.password` is handled (the `Obj.diff` in the update handler drops keys equal to the persisted record, and a masked `undefined`/empty value MUST NOT be treated as a real new secret). A masked-overwrite that blanks or nulls the secret is a regression this requirement forbids.

#### Scenario: Editing an application without touching the secret leaves it intact

- **WHEN** an admin loads an `OAuthApplication` (whose `secret` reads as masked) and updates an unrelated field
- **THEN** the persisted `secret` hash is unchanged
- **AND** authentication with the original secret still succeeds

#### Scenario: Deliberately setting a new secret rehashes it

- **WHEN** an admin submits a genuinely new plaintext `secret`
- **THEN** the persisted value is the bcrypt hash of the new plaintext
- **AND** authentication with the old secret no longer succeeds

### Requirement: Bootstrap seeding creates the confidential central application

When `o_auth_application` is empty, the bootstrap seeder SHALL create the central application `aurora` with `tokenEndpointAuthMethod = CLIENT_SECRET_BASIC`, the bcrypt hash of `OAUTH_APPLICATION_SECRET`, and one linked `AUTHORIZATION_CODE` client with redirect `{OAUTH_SIGN_IN_FRONTEND_URL}/auth/callback`. It SHALL NOT compare or replace a stored secret. Implements BR-OAUTH-APPLICATION-004.

#### Scenario: Fresh boot seeds the confidential central application

- **WHEN** the seeder runs on an empty `o_auth_application` table with `OAUTH_APPLICATION_SECRET` set
- **THEN** it creates `aurora` with `CLIENT_SECRET_BASIC` and a bcrypt hash of that secret
- **AND** it creates one `AUTHORIZATION_CODE` client with redirect `{OAUTH_SIGN_IN_FRONTEND_URL}/auth/callback` linked to `aurora`

#### Scenario: Boot against a populated table

- **WHEN** the seeder runs and `aurora` already has a secret
- **THEN** it writes nothing, also when the stored secret differs from the environment

### Requirement: The local mode demands the identification of the backend

In `local-provider` mode the boot SHALL demand `OAUTH_APPLICATION_CODE` and `OAUTH_APPLICATION_SECRET`: the backend identifies itself with them at its own issuer.

#### Scenario: Missing client identification in local mode

- **WHEN** the application boots with `OAUTH_STRATEGY=local-provider` and no `OAUTH_APPLICATION_CODE` or no `OAUTH_APPLICATION_SECRET`
- **THEN** the boot fails with a message that names the variable, also when the bootstrap seeder is off

### Requirement: The upgrade makes an existing central application confidential

The upgrade SHALL change the application `aurora` from `NONE` to `CLIENT_SECRET_BASIC` with no secret. In `local-provider` mode every boot, also in production with the bootstrap seeder off, SHALL then store the hash of `OAUTH_APPLICATION_SECRET` in a confidential `aurora` that has no secret. A confidential application with no secret cannot authenticate, so this write replaces no value of an operator.

#### Scenario: Existing installation

- **GIVEN** an installation whose `aurora` declares `NONE`
- **WHEN** the new version boots with `OAUTH_APPLICATION_SECRET` set
- **THEN** `aurora` declares `CLIENT_SECRET_BASIC` with the hash of that secret, and a user can sign in

#### Scenario: Second boot

- **WHEN** the application boots again
- **THEN** the boot writes nothing to `aurora`

#### Scenario: Other applications

- **WHEN** the upgrade runs on a hub with other applications
- **THEN** no other application changes
