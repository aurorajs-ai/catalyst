## MODIFIED Requirements

### Requirement: Auto-generated secret returned once

The `OAuthApplication.secret` SHALL be generated backend-side during provisioning (not supplied by the client) and returned EXACTLY ONCE in the create response, while the PERSISTED value SHALL be the bcrypt hash of that plaintext. The plaintext is generated before persist (`generateApplicationSecret()`: 32 random bytes as 64 hex chars) and travels into the credential bundle; the `OAuthApplication.secret` field is `type: 'password'`, so `OAuthCreateApplicationHandler`'s `@ApplySchema` hashes it on write. The HUB SHALL NOT expose any endpoint to re-read the secret after registration, and read masking (`@Format`) makes the stored hash unreadable as well. The create response SHALL include the credential bundle the satellite needs for its `.env`: the issuer URL, the application code (`client_id`), the generated PLAINTEXT secret, and the registered redirect URI. The satellite later presents this plaintext on its grant, and `bcrypt.compare` validates it against the stored hash (implements BR-HUB-APP-003, reinforced).

#### Scenario: Secret generated, hashed at rest, returned once in plaintext

- **WHEN** a `HubApp` is registered successfully
- **THEN** the create response includes the generated PLAINTEXT `OAUTH_APPLICATION_SECRET` together with `OAUTH_ISSUER_URL`, `OAUTH_APPLICATION_CODE`, and `OAUTH_REDIRECT_URI`
- **AND** the persisted `o_auth_application.secret` is the bcrypt hash of that plaintext, not the plaintext itself

#### Scenario: Secret never retrievable again

- **WHEN** the operator later queries or views the registered app through the HUB
- **THEN** the full secret is not returned by any read operation (no read path selects it, and the password mask drops it even if eager-loaded)

#### Scenario: Satellite authenticates with the bundle plaintext

- **WHEN** the satellite presents the plaintext secret from its one-time credential bundle on a token grant
- **THEN** `bcrypt.compare(plaintext, storedHash)` succeeds and the client is authenticated
