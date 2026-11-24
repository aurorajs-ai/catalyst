## MODIFIED Requirements

### Requirement: `OAuthApplication.secret` is stored as a bcrypt hash

The `secret` field of `OAuthApplication` MUST be persisted as a bcrypt hash, never as the plaintext value or a pre-computed hash supplied verbatim. The field is declared `type: 'password'` in `blueprint/o-auth/application.aurora.yaml`, so the platform password type handler bcrypt-hashes the value on write through any handler decorated with `@ApplySchema({ schema: OAuthApplicationFieldSchema, operation: 'create' | 'update' })`. The hashing parameters (bcrypt, cost factor) MUST match the convention already used for `IamUser.password` so the two stores stay consistent.

#### Scenario: Secret is hashed on create

- **WHEN** an `OAuthApplication` is created through `OAuthCreateApplicationHandler` with a plaintext `secret`
- **THEN** the value persisted in `o_auth_application.secret` is a bcrypt hash, not the plaintext
- **AND** the stored value begins with a bcrypt identifier (`$2a$` / `$2b$` / `$2y$`)

#### Scenario: Secret is hashed on update

- **WHEN** an `OAuthApplication` is updated through `OAuthUpdateApplicationByIdHandler` with a new plaintext `secret`
- **THEN** the value persisted is the bcrypt hash of the new plaintext
- **AND** no plaintext secret is ever written to the column
