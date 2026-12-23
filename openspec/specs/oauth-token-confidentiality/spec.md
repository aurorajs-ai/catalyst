# oauth-token-confidentiality Specification

## Purpose

Guarantees that the stored value of an issued OAuth token (access or refresh) is readable only by
the server itself: no API read surface returns it, while the exact-value lookups that authenticate
the refresh and revoke flows keep working, and the token columns carry a bounded declared length.

## Requirements

### Requirement: An issued OAuth token is never returned by an API read surface

The system MUST NOT return the value of an issued access or refresh token on any API read path — a GraphQL query field, a REST endpoint, or a nested relation sub-selection — regardless of the caller's permissions. This SHALL hold by construction: neither `OAuthAccessToken` nor `OAuthRefreshToken` stores the token value (see "Token values are never persisted in clear"), so no read surface, query clause, aggregation alias, raw read or relation can reach it. `OAuthRefreshToken.tokenHash` is a one-way SHA-256 digest of a 384-bit random value; it MAY be read by an authorized caller because it cannot be presented as a credential to any endpoint.

#### Scenario: Listing another account's access tokens returns no token value

- **GIVEN** a caller holding the `oAuth.accessToken.get` and `oAuth.refreshToken.get` permissions
- **WHEN** the caller queries the access and refresh tokens of a different account
- **THEN** no returned field carries a value usable as a Bearer token or as a `refresh_token`

#### Scenario: A nested relation does not leak the paired token

- **WHEN** a read of `OAuthAccessToken` eager-loads its `refreshToken` relation, or the reverse
- **THEN** the nested record carries no token value

#### Scenario: No raw read path exists

- **WHEN** the API surface of `o-auth/access-token` and `o-auth/refresh-token` is inspected
- **THEN** neither module exposes a `getRaw` operation

#### Scenario: An aggregation alias no longer routes the token past masking

- **WHEN** a caller aggregates a field named `token` under any `as` alias, on `get` or on `paginate`
- **THEN** no response field carries a token value, because neither aggregate stores one

#### Scenario: The prefix oracle and the order clause are refused

- **WHEN** a caller filters with `where: { token: { iLike: '<prefix>%' } }` or sorts with `order: [{ field: 'token' }]`
- **THEN** no response differs between a correct and an incorrect prefix of an issued token
- **AND** no stored column holds a token value that such a clause could probe

#### Scenario: A digest cannot be replayed

- **WHEN** a client presents a row's `tokenHash` as `refresh_token` to the refresh grant or as `token` to the revocation endpoint
- **THEN** the refresh grant responds `invalid_grant`
- **AND** the revocation endpoint returns success without revoking that row

### Requirement: Server-side lookup by exact token value keeps authenticating the token flows

The system MUST resolve a refresh-token row from a presented refresh token by computing the SHA-256 hex digest of the presented value and matching it exactly against the unique `tokenHash` column, because the refresh grant and the revocation endpoint identify the presented credential that way. The lookup MUST NOT require any masked-property exemption, since `tokenHash` is not a masked property. An access-token row is resolved only by its primary key (the JWT `jti`), never by token value. The value handed back to the client at issuance SHALL come from the signer, never from a database read.

#### Scenario: Refresh grant still rotates the token pair

- **GIVEN** a valid, unexpired, unrevoked refresh token
- **WHEN** the client presents it to the refresh grant
- **THEN** the row is found by the digest of the presented value
- **AND** the old access and refresh tokens are revoked and a new pair is issued

#### Scenario: Revocation still finds the presented token

- **GIVEN** a valid refresh token
- **WHEN** the client presents it to the revocation endpoint
- **THEN** the row is found by the digest of the presented value and both paired tokens are marked revoked

#### Scenario: The issuance response carries the real token

- **WHEN** any grant succeeds
- **THEN** the `access_token` and `refresh_token` of the response are the values produced by the signer for that request

### Requirement: No generated frontend read surface renders a token

The generated frontend of `o-auth/access-token` and `o-auth/refresh-token` MUST NOT select, list, or render a token value. Because neither aggregate declares a token-value property, the regenerated fragments, columns and forms SHALL carry no such field with no hand-written trim of any generated document.

#### Scenario: Fragments, columns and forms omit the token

- **WHEN** the frontend artifacts of either module are inspected after regeneration
- **THEN** no fragment selects, no list column declares and no form control binds a `token` field

#### Scenario: The relation column of the sibling module does not render a token

- **WHEN** the access-token list is inspected
- **THEN** its refresh-token relation column renders no token value

#### Scenario: No hand-written security trim remains

- **WHEN** the generated GraphQL documents of either module are inspected
- **THEN** no hand-written comment excludes a token field from a selection set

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
