## ADDED Requirements

### Requirement: Every token issuance refreshes the account's `dPermissions` snapshot

All three grant flows — `password`, `authorization_code`, and `refresh_token` — SHALL refresh the issuing account's denormalized `dPermissions` snapshot at the point where they load the account, by requesting the refresh from the cross-BC account loader (`IAccountLoader.loadById(accountId, { refreshPermissions: true })`). This closes the staleness window so that a login and every access-token renewal re-materialize the account's effective permissions from its current roles → permissions.

This requirement adds a refresh side-effect at the existing account-load step; it does NOT change any existing grant validation, the token response shape (`{ access_token, token_type, expires_in, refresh_token }`), or the JWT claims (`{ aci }` only). The single-use code, code-expiry, clientId/redirect_uri binding, and PKCE S256 invariants of the authorization_code grant (BR-OAUTH-AUTHCODE-001 … 005) are unaffected — the refresh is layered AFTER the account is confirmed loadable, and per the account-loader spec it is fail-soft, so it can never turn a successful issuance into a failure.

The refresh behavior itself (recompute from current roles, write-only-if-changed, fail-soft fallback to the stored snapshot) is specified by the `account-loader-permission-refresh` capability and MUST NOT be duplicated in the grant services.

#### Scenario: Password grant refreshes permissions at issuance

- **WHEN** a valid `grant_type=password` request issues tokens for an account whose role permissions changed since its snapshot was last computed
- **THEN** the account is loaded with `refreshPermissions: true` before tokens are signed
- **AND** the account's `dPermissions` is recomputed from its current roles → permissions
- **AND** the token response shape and all existing password-grant validations are unchanged

#### Scenario: Authorization code grant refreshes permissions at issuance

- **WHEN** a valid `grant_type=authorization_code` exchange issues tokens (after the code, binding, and PKCE checks pass)
- **THEN** the bound account is loaded with `refreshPermissions: true` before tokens are signed
- **AND** the authorization-code invariants (BR-OAUTH-AUTHCODE-001 … 005) are honored exactly as before
- **AND** the recompute occurs after the account is confirmed loadable, never altering the code-exchange outcome

#### Scenario: Refresh token grant refreshes permissions at renewal

- **WHEN** a valid `grant_type=refresh_token` request rotates the token pair for an account
- **THEN** the account is loaded with `refreshPermissions: true` before the new tokens are signed
- **AND** the refresh-token rotation behavior (revoke old pair, issue new pair, log `OAuthCredential`) is unchanged

#### Scenario: Permission refresh failure never blocks token issuance

- **WHEN** any grant flow issues tokens and the loader's permission recompute fails internally
- **THEN** token issuance still succeeds with the account's stored `dPermissions`
- **AND** the failure does not surface as an OAuth error to the client
