# oauth-application-secret-hashing Specification

## Purpose
Defines the storage, write-time hashing, read-time masking, and verification contract for `OAuthApplication.secret`. After this capability the secret is bcrypt-hashed at rest, masked on every read path, and verified with `bcrypt.compare` on every grant. Seeding is idempotent (no double-hash on reboot) and a migration path is documented for pre-existing plaintext rows.

## Requirements

### Requirement: `OAuthApplication.secret` is stored as a bcrypt hash

The `secret` field of `OAuthApplication` MUST be persisted as a bcrypt hash, never as the plaintext value or a pre-computed hash supplied verbatim. The field is declared `type: 'password'` in `cliter/o-auth/application.aurora.yaml`, so the platform password type handler bcrypt-hashes the value on write through any handler decorated with `@ApplySchema({ schema: OAuthApplicationFieldSchema, operation: 'create' | 'update' })`. The hashing parameters (bcrypt, cost factor) MUST match the convention already used for `IamUser.password` so the two stores stay consistent.

#### Scenario: Secret is hashed on create

- **WHEN** an `OAuthApplication` is created through `OAuthCreateApplicationHandler` with a plaintext `secret`
- **THEN** the value persisted in `o_auth_application.secret` is a bcrypt hash, not the plaintext
- **AND** the stored value begins with a bcrypt identifier (`$2a$` / `$2b$` / `$2y$`)

#### Scenario: Secret is hashed on update

- **WHEN** an `OAuthApplication` is updated through `OAuthUpdateApplicationByIdHandler` with a new plaintext `secret`
- **THEN** the value persisted is the bcrypt hash of the new plaintext
- **AND** no plaintext secret is ever written to the column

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

Client (application) authentication MUST verify the presented `client_secret` against the stored bcrypt hash with `bcrypt.compare`, NOT a literal string comparison. This is implemented in `oAuthAuthenticateApplication` and mirrors `IamFindUserByUsernamePasswordService`'s `bcrypt.compareSync(password, user.password)`. The not-found and mismatch cases MUST remain indistinguishable to the caller (no application-code enumeration); the dummy-compare on the not-found path is preserved so timing does not betray whether the code existed. This step runs for every grant type (password, authorization_code, refresh_token).

#### Scenario: Correct secret authenticates

- **WHEN** a confidential client presents a `client_secret` whose plaintext matches the stored bcrypt hash of the resolved `OAuthApplication`
- **THEN** `bcrypt.compare(presentedPlaintext, storedHash)` returns true and authentication succeeds

#### Scenario: Wrong secret is rejected as invalid_client

- **WHEN** a client presents a `client_secret` whose plaintext does not match the stored hash
- **THEN** authentication fails with `invalid_client`

#### Scenario: Unknown application code is indistinguishable from a wrong secret

- **WHEN** a client presents a `client_id` (`code`) that matches no `OAuthApplication`
- **THEN** a dummy comparison runs, and the response is `invalid_client`, indistinguishable in error and timing from a wrong-secret case

### Requirement: Bootstrap seeding is idempotent and never double-hashes

The bootstrap seeder MUST seed the central app ("aurora") with a PLAINTEXT secret and let the password type handler hash it on write via the create handler's `@ApplySchema`. The seeder's drift-reconcile check MUST use `bcrypt.compare(plaintextConstant, existing.secret)` to decide whether the stored secret already corresponds to the configured plaintext; it MUST NOT use a literal `!==`. A second (and every subsequent) boot MUST NOT re-write the secret when it already matches, because re-writing through the hashing handler would bcrypt-hash the already-hashed value and break login.

#### Scenario: Fresh boot seeds a hashed secret from plaintext

- **WHEN** the seeder runs against a database with no bootstrap `OAuthApplication`
- **THEN** it creates the application through the create handler with the plaintext secret
- **AND** the persisted `secret` is the bcrypt hash of that plaintext

#### Scenario: Second boot is a no-op for the secret

- **WHEN** the seeder runs again and the stored `secret` already matches the configured plaintext via `bcrypt.compare`
- **THEN** the seeder does NOT issue an update for the secret
- **AND** the stored hash is unchanged (no double-hash)

#### Scenario: Drifted secret is reconciled exactly once

- **WHEN** the seeder runs and `bcrypt.compare(plaintextConstant, existing.secret)` is false (a genuinely drifted or legacy value)
- **THEN** the seeder updates the secret with the plaintext through a path that hashes it once
- **AND** the next boot finds it matching and performs no further write

### Requirement: Pre-existing unhashed secrets are migrated on boot

Existing databases may hold secrets stored as plaintext or as a verbatim pre-computed hash used as the literal value. The bootstrap app's stored secret MUST be migrated to a real bcrypt hash of the configured plaintext on boot: the seeder detects whether the stored value already corresponds to the configured plaintext (`bcrypt.compare`) and, if not, rewrites it once (the reconcile path above). For satellite apps provisioned by H1 with a plaintext secret, the design MUST document the chosen strategy (re-registration vs. on-boot detect-and-hash of unhashed rows) so those apps do not silently break authentication.

#### Scenario: Legacy hash-literal bootstrap secret is healed

- **WHEN** the bootstrap app's stored `secret` is a legacy pre-computed hash that does not correspond to the configured plaintext under `bcrypt.compare`
- **THEN** the seeder rewrites it once to the bcrypt hash of the configured plaintext
- **AND** a password-grant login with the configured plaintext succeeds afterward

#### Scenario: Satellite app with a plaintext secret is addressed by the documented migration

- **WHEN** a satellite `OAuthApplication` exists with a plaintext `secret` from before this change
- **THEN** the documented migration strategy (re-registration or detect-and-hash) restores a working `bcrypt.compare` for that app's stored secret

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
