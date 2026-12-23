# Spec Delta

## ADDED Requirements

### Requirement: Bootstrap seeding creates the confidential central application

When `o_auth_application` is empty, the bootstrap seeder SHALL create the central application `aurora` with `tokenEndpointAuthMethod = CLIENT_SECRET_BASIC`, the bcrypt hash of `OAUTH_APPLICATION_SECRET`, and one linked `AUTHORIZATION_CODE` client with redirect `{OAUTH_SIGN_IN_FRONTEND_URL}/auth/callback`. It SHALL NOT compare or replace a stored secret. Successor of BR-OAUTH-APPLICATION-003 (to be promoted).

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

## REMOVED Requirements

### Requirement: Bootstrap seeding creates the public central application only on an empty table

**Reason**: The backend of the SPA is a confidential client (RFC 10017 §6.1.3.1), so `aurora` needs a secret.

**Migration**: "Bootstrap seeding creates the confidential central application" and "The upgrade makes an existing central application confidential". A project whose mobile application used the code `aurora` registers the public application `aurora-mobile`.
