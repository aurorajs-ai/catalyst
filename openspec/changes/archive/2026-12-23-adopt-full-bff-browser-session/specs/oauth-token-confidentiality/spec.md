# Spec Delta

## MODIFIED Requirements

### Requirement: Token values are never persisted in clear

The access JWT value MUST NOT be persisted anywhere: `o_auth_access_token` has no column for it, and revocation state is keyed by the row id carried as `jti`. The refresh token MUST be persisted only as its SHA-256 lowercase hex digest in `o_auth_refresh_token.token_hash` (`char(64)`, unique). Neither table carries a `token` column. This applies to the token ISSUER. The one exception is a backend that acts as the OAuth CLIENT of its own browser sessions: it MUST present the tokens later, so it stores them encrypted, never in clear (`oauth-browser-session`; exception to BR-OAUTH-ACCESSTOKEN-004).

#### Scenario: No access token value in the database

- **WHEN** any grant or the impersonation flow issues an access token
- **THEN** no column of `o_auth_access_token`, `o_auth_refresh_token` or `o_auth_credential` contains the JWT string

#### Scenario: Refresh token stored as digest only

- **WHEN** a refresh token is issued
- **THEN** `o_auth_refresh_token.token_hash` equals `sha256(refresh_token)` in lowercase hex
- **AND** no column contains the raw refresh token

#### Scenario: The client side stores the tokens encrypted

- **WHEN** a browser session is opened
- **THEN** `o_auth_browser_session` contains the tokens only in encrypted form
- **AND** the tables of the issuer keep the values above
