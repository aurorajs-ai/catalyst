# oauth-token-issuance Specification

## Purpose
TBD - created by archiving change add-local-provider-oauth2-password-grant. Update Purpose after archive.

## Requirements

### Requirement: `POST /api/oauth/token` endpoint follows RFC 6749 strictly

The system MUST expose a single token endpoint at `POST /api/o-auth/token` that conforms to RFC 6749 §6 (Refresh Token Grant) and §4.1 (Authorization Code Grant). The endpoint SHALL accept request bodies with `Content-Type: application/x-www-form-urlencoded` ONLY; requests with any other Content-Type MUST be rejected with HTTP 415. The endpoint SHALL identify and authenticate the client as defined by "Client authentication follows the application's declared token endpoint auth method", where `client_id` is the `OAuthApplication.code` (RFC 6749 §2.2 — the application code IS the public client identifier); requests with no client identification, malformed credentials or failed authentication MUST be rejected with HTTP 401 and body `{ "error": "invalid_client" }`.

The endpoint SHALL support exactly two values of the `grant_type` body parameter: `refresh_token` and `authorization_code`. Any other value — `password` included — MUST be rejected with HTTP 400 and body `{ "error": "unsupported_grant_type" }`.

#### Scenario: Endpoint mounted at /api/oauth/token

- **WHEN** the application boots with `OAUTH_STRATEGY=local-provider`
- **THEN** an HTTP route `POST /api/o-auth/token` is registered
- **AND** a `GET /.well-known/jwks.json` route is registered

#### Scenario: Wrong Content-Type rejected

- **WHEN** a client sends `POST /api/o-auth/token` with `Content-Type: application/json`
- **THEN** the response is HTTP 415
- **AND** no token is issued

#### Scenario: Missing Basic auth rejected

- **WHEN** a client sends `POST /api/o-auth/token` without an `Authorization` header and without a `client_id` form parameter
- **THEN** the response is HTTP 401 with body `{ "error": "invalid_client" }`

#### Scenario: Unknown application code rejected

- **WHEN** a client sends `POST /api/o-auth/token` with `Authorization: Basic` carrying a `client_id` that does not match any `OAuthApplication.code`
- **THEN** the response is HTTP 401 with body `{ "error": "invalid_client" }`

#### Scenario: Wrong application secret rejected

- **WHEN** a client sends a `client_id` matching an existing `CLIENT_SECRET_BASIC` application but a `client_secret` whose plaintext does not match the stored bcrypt hash
- **THEN** `bcrypt.compare` returns false and the response is HTTP 401 with body `{ "error": "invalid_client" }`
- **AND** the response is indistinguishable from the unknown-application-code case (no application-code enumeration)

#### Scenario: Application not authorized for the requested grant

- **WHEN** a client authenticates successfully but the application has NO linked `OAuthClient` whose `grantType` matches the requested `grant_type`
- **THEN** the response is HTTP 400 with body `{ "error": "unauthorized_client" }`

#### Scenario: Unknown grant_type rejected

- **WHEN** a client sends `grant_type=client_credentials` (or any other unsupported value)
- **THEN** the response is HTTP 400 with body `{ "error": "unsupported_grant_type" }`

#### Scenario: Password grant is unsupported

- **WHEN** a client sends `grant_type=password` with `username` and `password`
- **THEN** the response is HTTP 400 with body `{ "error": "unsupported_grant_type" }`
- **AND** no credential verification runs and no token is issued

#### Scenario: authorization_code grant is accepted and dispatched

- **WHEN** a client sends `grant_type=authorization_code` with valid client authentication
- **THEN** the request is NOT rejected with `unsupported_grant_type`
- **AND** it is dispatched to the authorization code exchange defined by the `oauth-authorization-code` capability

### Requirement: JWT payload contains only minimal claims

The issued access JWT MUST contain exactly these claims and no others (RFC 9068 §2.2, RFC 7519 §4.1): `sub` (account id, UUID string), `jti` (the id of the `OAuthAccessToken` row persisted for this token), `client_id` (the `OAuthApplication.code` that requested the token), `aud` (equal to `client_id`), `iss` (the single issuer value shared by the signer and every verifier), `iat`, `exp`. An impersonation token MUST additionally carry `act` (RFC 8693 §4.1), an object whose `sub` is the UUID string of the account that requested the impersonation, and no other extra claim; tokens issued by the `refresh_token` and `authorization_code` grants MUST NOT carry `act`. The token MUST NOT carry `aci`, `scope`, `dPermissions`, `dApplicationCodes`, `dTenants`, `roles`, `email`, `username`, or any other denormalized account data. The JOSE header MUST be `{ alg: "RS256", typ: "at+jwt", kid: <the kid published by the JWKS endpoint> }`. The token MUST be signed with RS256 using the private key loaded from `OAUTH_PRIVATE_KEY_PATH`.

#### Scenario: JWT payload shape

- **WHEN** the authorization code grant issues a token for `accountId="abc-123"` requested by application `HUB`
- **THEN** the decoded payload has exactly the keys `sub`, `jti`, `client_id`, `aud`, `iss`, `iat`, `exp`
- **AND** `sub` is `"abc-123"`, `client_id` and `aud` are `"HUB"`, and `jti` is the id of the persisted `o_auth_access_token` row

#### Scenario: Impersonation JWT payload shape

- **WHEN** the impersonation flow issues a token for target `accountId="abc-123"` on behalf of actor `accountId="admin-9"`
- **THEN** the decoded payload carries the seven standard keys plus `act: { sub: "admin-9" }` and nothing else

#### Scenario: JWT signed with RS256

- **WHEN** the header of any issued access JWT is inspected
- **THEN** `alg` is `"RS256"`, `typ` is `"at+jwt"`
- **AND** `kid` equals the `kid` of the single key served by `GET /.well-known/jwks.json`

#### Scenario: JWT exp respects JWT_ACCESS_TTL_SECONDS

- **WHEN** `JWT_ACCESS_TTL_SECONDS=3600` is set
- **THEN** the issued JWT has `exp - iat == 3600`

#### Scenario: Impersonation exp is governed by its own setting

- **WHEN** `JWT_IMPERSONATION_TTL_SECONDS=900` is set and an impersonation token is issued
- **THEN** that JWT has `exp - iat == 900`
- **AND** tokens issued by the two grant flows still honor `JWT_ACCESS_TTL_SECONDS`

### Requirement: Refresh tokens are opaque random strings, not JWTs

The refresh token returned to the client MUST be a cryptographically secure URL-safe random string of exactly 64 characters. It MUST NOT be a JWT; consumers cannot decode it to extract claims. Validation is done exclusively via database lookup of its SHA-256 hex digest against the unique `OAuthRefreshToken.tokenHash` column; the raw value exists only in the issuance response.

#### Scenario: Refresh token shape

- **WHEN** an authorization code exchange succeeds and returns `refresh_token`
- **THEN** `refresh_token` is a 64-character URL-safe string (only `[A-Za-z0-9_-]`)
- **AND** attempting to decode it as a JWT fails

#### Scenario: Refresh tokens are unique per issuance

- **WHEN** two successful issuances run back-to-back for the same account
- **THEN** the two returned `refresh_token` values differ

#### Scenario: Only the digest is stored

- **WHEN** the `o_auth_refresh_token` row of an issued refresh token is read server-side
- **THEN** it carries the 64-character lowercase hex SHA-256 of the returned value
- **AND** no column holds the returned value itself

### Requirement: JWKS endpoint exposes the public verification key

The system MUST expose `GET /.well-known/jwks.json` (NOT under the `/api` prefix; this is by RFC convention served at the root). The endpoint SHALL read the PEM file at `OAUTH_PUBLIC_KEY_PATH` and return a JSON document conforming to RFC 7517 with a single key entry: `{ keys: [{ kty: "RSA", alg: "RS256", use: "sig", kid: "<sha256 of the PEM>", n: "<base64url modulus>", e: "<base64url exponent>" }] }`.

#### Scenario: JWKS document served

- **WHEN** the application boots with `OAUTH_STRATEGY=local-provider`
- **AND** `OAUTH_PUBLIC_KEY_PATH` points to a valid PEM file
- **AND** a client sends `GET /.well-known/jwks.json`
- **THEN** the response is HTTP 200 with `Content-Type: application/json`
- **AND** the body has shape `{ "keys": [{ "kty": "RSA", "alg": "RS256", "use": "sig", "kid": <string>, "n": <string>, "e": <string> }] }`

#### Scenario: Another catalyst can validate tokens against this JWKS

- **WHEN** a second catalyst instance boots in `OAUTH_STRATEGY=aurora-hub` mode with `OAUTH_HUB_SERVER_URL` pointing to this instance
- **AND** receives a Bearer token issued by this instance's `local-provider`
- **THEN** that second instance successfully validates the token using the JWKS served by this endpoint

### Requirement: `OAuthCredential` aggregate logs every successful token issuance

The system MUST persist exactly one `OAuthCredential` row per successful response from `POST /api/o-auth/token`, and exactly one row per successful impersonation issued by the impersonation flow. The row MUST contain `grantType` (enum: `PASSWORD`, `REFRESH_TOKEN`, `AUTHORIZATION_CODE`, `IMPERSONATION`; `PASSWORD` is kept only so audit rows written before the grant was removed stay readable, and no writer emits it), `accountId` (the account the token acts as — the target account for an impersonation), `accessTokenId` (FK to the newly created access token), `refreshTokenId` (FK to the newly created refresh token, may be null if no refresh token was issued, and always null for `IMPERSONATION`), `impersonatorAccountId` (FK to the account that requested an impersonation; null for every other grant type), `ipAddress` (string, max 45 chars to fit IPv6), `userAgent` (string, max 255 chars, may be truncated). It MUST NOT contain `clientSecret`, `password`, `redirect`, or any other sensitive data. A failed token issuance (any HTTP 400/401 response) and a refused impersonation MUST NOT persist an `OAuthCredential` row.

The write contract of this audit row MUST be typed, not untyped: the credential write payload SHALL
be declared with the aggregate's canonical create-input type, so `grantType` is bound to
`OAuthCredentialGrantTypeEnum` and every writer must name one of its members. A value outside the
enum — a misspelling included — SHALL fail at compile time instead of at persistence time
(implements the compile-time half of `BR-OAUTH-CREDENTIAL-003`, whose row shape is unchanged). This
obligation covers every writer of the aggregate: the two grants and the impersonation flow.

#### Scenario: Successful issuance persists Credential row

- **WHEN** an authorization code exchange succeeds
- **THEN** a single row exists in `o_auth_credential` with `grantType=AUTHORIZATION_CODE`, matching `accountId`, FK to the new access and refresh tokens, a null `impersonatorAccountId`, the requester's IP, and the User-Agent header truncated to 255 chars

#### Scenario: Successful impersonation persists Credential row

- **WHEN** an impersonation succeeds
- **THEN** a single row exists in `o_auth_credential` with `grantType=IMPERSONATION`, `accountId` set to the target account, `impersonatorAccountId` set to the requesting account, FK to the new access token, a null `refreshTokenId`, the requester's IP, and the User-Agent header truncated to 255 chars

#### Scenario: Failed issuance does NOT persist Credential row

- **WHEN** a code exchange fails with `invalid_grant`
- **THEN** no new row exists in `o_auth_credential` for that attempt

#### Scenario: Refused impersonation does NOT persist Credential row

- **WHEN** an impersonation request is refused by any veto or authorization check
- **THEN** no new row exists in `o_auth_credential` for that attempt

#### Scenario: Credential row does not contain client_secret or password

- **WHEN** any `OAuthCredential` row is inspected
- **THEN** no column or field contains the plaintext `client_secret` or `password` from any request body

#### Scenario: Historical PASSWORD rows stay readable

- **GIVEN** an `o_auth_credential` row written with `grantType=PASSWORD` before the grant was removed
- **WHEN** the credential list is read through the admin API
- **THEN** the row is returned with `grantType=PASSWORD` and the read does not fail

#### Scenario: The credential write payload is typed

- **WHEN** the credential write service and its three callers are inspected
- **THEN** the payload parameter carries the aggregate's canonical create-input type, not `any`
- **AND** every caller passes a named member of `OAuthCredentialGrantTypeEnum`

#### Scenario: An invalid grant type does not compile

- **WHEN** a writer is changed to pass a grant type value outside the enum, such as a misspelled
  `'IMPERSONATON'`
- **THEN** the TypeScript build fails

### Requirement: Rate limiting on `/api/oauth/token`

The endpoint `POST /api/oauth/token` MUST be rate-limited via `@nestjs/throttler`. The limit SHALL default to 5 requests per 60_000 ms (1 minute) per remote IP address, configurable via env vars `THROTTLE_OAUTH_TOKEN_LIMIT` (default 5) and `THROTTLE_OAUTH_TOKEN_TTL_MS` (default 60000). Requests in excess of the limit MUST be rejected with HTTP 429 and the standard `Retry-After` header. No other endpoint in the application is required to carry rate limiting in this phase.

#### Scenario: 6th request within 1 minute throttled

- **WHEN** the same IP sends 6 requests to `POST /api/oauth/token` within 60 seconds with defaults
- **THEN** the first 5 are processed normally (any of them may succeed or fail by credentials)
- **AND** the 6th returns HTTP 429 with a `Retry-After` header

#### Scenario: Throttle limit configurable

- **WHEN** the application boots with `THROTTLE_OAUTH_TOKEN_LIMIT=100`
- **THEN** 100 requests within the TTL window are processed
- **AND** the 101st is throttled

### Requirement: Every token issuance refreshes the account's `dPermissions` snapshot

Both grant flows — `authorization_code` and `refresh_token` — SHALL refresh the issuing account's denormalized `dPermissions` snapshot at the point where they load the account, by requesting the refresh from the cross-BC account loader (`IAccountLoader.loadById(accountId, { refreshPermissions: true })`). This closes the staleness window so that a login and every access-token renewal re-materialize the account's effective permissions from its current roles → permissions.

This requirement adds a refresh side-effect at the existing account-load step; it does NOT change any existing grant validation, the token response shape (`{ access_token, token_type, expires_in, refresh_token }`), or the JWT claim set defined by "JWT payload contains only minimal claims" (identity only, no permission data). The single-use code, code-expiry, clientId/redirect_uri binding, and PKCE S256 invariants of the authorization_code grant (BR-OAUTH-AUTHCODE-001 … 004 and the successor of BR-OAUTH-AUTHCODE-005) are unaffected — the refresh is layered AFTER the account is confirmed loadable and active, and per the account-loader spec it is fail-soft, so it can never turn a successful issuance into a failure.

The refresh behavior itself (recompute from current roles, write-only-if-changed, fail-soft fallback to the stored snapshot) is specified by the `account-loader-permission-refresh` capability and MUST NOT be duplicated in the grant services.

#### Scenario: Password grant refreshes permissions at issuance

- **WHEN** a `grant_type=password` request arrives
- **THEN** it is rejected with `unsupported_grant_type` before any account is loaded
- **AND** no `dPermissions` recompute runs for it

#### Scenario: Authorization code grant refreshes permissions at issuance

- **WHEN** a valid `grant_type=authorization_code` exchange issues tokens (after the code, binding, and PKCE checks pass)
- **THEN** the bound account is loaded with `refreshPermissions: true` before tokens are signed
- **AND** the authorization-code invariants are honored exactly as before
- **AND** the recompute occurs after the account is confirmed loadable, never altering the code-exchange outcome

#### Scenario: Refresh token grant refreshes permissions at renewal

- **WHEN** a valid `grant_type=refresh_token` request rotates the token pair for an account
- **THEN** the account is loaded with `refreshPermissions: true` before the new tokens are signed
- **AND** the refresh-token rotation behavior (revoke old pair, issue new pair, log `OAuthCredential`) is unchanged

#### Scenario: Permission refresh failure never blocks token issuance

- **WHEN** any grant flow issues tokens and the loader's permission recompute fails internally
- **THEN** token issuance still succeeds with the account's stored `dPermissions`
- **AND** the failure does not surface as an OAuth error to the client

### Requirement: Token retention service purges expired data daily

The system MUST run a scheduled task at 03:00 UTC daily that DELETEs rows from `o_auth_access_token`, `o_auth_refresh_token`, `o_auth_session` and `o_auth_credential` according to retention windows configured via env vars: `OAUTH_ACCESS_TOKEN_RETENTION_DAYS` (default 7, measured from `expiresAt`), `OAUTH_REFRESH_TOKEN_RETENTION_DAYS` (default 7, measured from `expiresAt`), `OAUTH_SESSION_RETENTION_DAYS` (default 7, measured from `expiresAt`), `OAUTH_CREDENTIAL_RETENTION_DAYS` (default 90, measured from `createdAt`). The task MUST execute regardless of which `OAUTH_STRATEGY` is configured; running multiple instances concurrently is acceptable because the DELETEs are idempotent.

#### Scenario: Retention deletes old access tokens

- **WHEN** the retention task runs
- **AND** there exist `o_auth_access_token` rows whose `expiresAt` is older than `OAUTH_ACCESS_TOKEN_RETENTION_DAYS` ago
- **THEN** those rows are deleted
- **AND** rows newer than the threshold remain

#### Scenario: Retention deletes old hub sessions

- **WHEN** the retention task runs
- **AND** there exist `o_auth_session` rows whose `expiresAt` is older than `OAUTH_SESSION_RETENTION_DAYS` ago
- **THEN** those rows are deleted
- **AND** rows newer than the threshold remain

#### Scenario: Retention deletes old credential logs

- **WHEN** the retention task runs with `OAUTH_CREDENTIAL_RETENTION_DAYS=90`
- **AND** there exist `o_auth_credential` rows whose `createdAt` is older than 90 days
- **THEN** those rows are deleted

#### Scenario: Retention is configurable

- **WHEN** the application boots with `OAUTH_CREDENTIAL_RETENTION_DAYS=30`
- **AND** the retention task runs
- **THEN** rows with `createdAt` older than 30 days are deleted instead of older than 90

### Requirement: Refresh token grant rotates the refresh token and is bound to its issuing client

When `grant_type=refresh_token`, the endpoint MUST require the body parameter `refresh_token`. Before processing the token, the handler SHALL authenticate the client application as defined by "Client authentication follows the application's declared token endpoint auth method": a `NONE` application is identified by `client_id` alone, a `CLIENT_SECRET_BASIC` application must present its secret over HTTP Basic, and every failure — unknown `client_id` included — yields `invalid_client`, indistinguishable in body and timing.

No `OAuthClient` of a particular `grantType` is resolved: the refresh token is bound to the client that issued it (RFC 6749 §6, §10.4). After the refresh row and its paired access row are loaded, the issuing client of that access row MUST belong to the authenticated application; otherwise the response is `unauthorized_client`, before any rotation.

The handler SHALL then look up the `OAuthRefreshToken` row by the SHA-256 hex digest of the presented value (`tokenHash`). A missing or expired row MUST yield HTTP 400 `invalid_grant`. A row that is already revoked is a **reuse**: the handler MUST revoke every refresh token of that row's `familyId` and every access token paired with them, then respond `invalid_grant` (implements BR-OAUTH-REFRESHTOKEN-001). The handler MUST reject with `invalid_grant` when the paired access row is missing or already revoked (account-wide revocation revokes access rows before refresh rows, so a live refresh row can briefly point at a revoked access row), and when the bound account is missing or inactive.

Rotation MUST be atomic per row: the old refresh token is revoked by a conditional update that succeeds only while the row is still unrevoked; when that update affects zero rows (a concurrent request rotated it first) the request MUST be rejected with `invalid_grant` and MUST NOT issue tokens nor revoke the family. Successful refresh MUST:

1. Revoke the old `OAuthRefreshToken` through the conditional update (single-use refresh tokens per RFC 6819 §5.2.2.3).
2. Mark the associated old `OAuthAccessToken` as `isRevoked=true`.
3. Issue a new access JWT and a new opaque refresh token following the same procedure as the authorization code exchange; the new refresh row inherits the old row's `familyId`.
4. Persist new `OAuthAccessToken` (with `clientId` = the issuing `OAuthClient.id` of the old pair), `OAuthRefreshToken`, and `OAuthCredential` rows. The `OAuthCredential.grantType` MUST be `REFRESH_TOKEN`.
5. Return HTTP 200 with the new pair.

#### Scenario: Successful refresh

- **WHEN** a request carries valid client authentication (the application owns the client that issued the token), `grant_type=refresh_token` with a valid, non-expired, non-revoked `refresh_token` of an active account
- **THEN** the response is HTTP 200 with new `access_token` and new `refresh_token`
- **AND** the old `OAuthRefreshToken` row is updated to `isRevoked=true`
- **AND** the old `OAuthAccessToken` row is updated to `isRevoked=true`
- **AND** the new refresh row carries the same `familyId` as the old one
- **AND** a new `OAuthCredential` row exists with `grantType=REFRESH_TOKEN`

#### Scenario: Two concurrent refreshes with the same token yield at most one pair

- **WHEN** two refresh requests present the same valid refresh token concurrently
- **THEN** exactly one responds HTTP 200 with a new pair
- **AND** the other responds HTTP 400 with `error: "invalid_grant"`
- **AND** exactly one new refresh row exists in the family

#### Scenario: Reuse of a revoked refresh token revokes the family

- **GIVEN** refresh token R1 was rotated into R2 (R1 revoked, R2 live, same family)
- **WHEN** a request presents R1 again
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`
- **AND** R2 and every access token paired with a refresh token of the family are `isRevoked=true`
- **AND** a later request presenting R2 responds `invalid_grant`

#### Scenario: Refresh with revoked token rejected

- **WHEN** a request carries valid client authentication and a `refresh_token` whose row has `isRevoked=true`
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`
- **AND** no new tokens are issued
- **AND** every refresh and access token of that row's family is revoked (reuse detection)

#### Scenario: Refresh for an inactive account rejected

- **WHEN** a request presents a valid refresh token whose account has `isActive=false`
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`
- **AND** no new tokens are issued and the presented row is not rotated

#### Scenario: Refresh with expired token rejected

- **WHEN** a request carries valid client authentication and a `refresh_token` whose `expiresAt` is in the past
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`

#### Scenario: Refresh with unknown token rejected

- **WHEN** a request carries valid client authentication and a `refresh_token` whose SHA-256 digest matches no row
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`

#### Scenario: Refresh with a revoked paired access row rejected

- **GIVEN** a live refresh token whose paired access row is already `isRevoked=true`
- **WHEN** a request presents that refresh token
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`
- **AND** the presented row is not rotated and no new tokens are issued

#### Scenario: Refresh token issued to another application rejected

- **WHEN** a request carries valid client authentication for an application that does NOT own the client recorded on the paired access row
- **THEN** the response is HTTP 400 with `error: "unauthorized_client"`
- **AND** no row is rotated and no new tokens are issued

### Requirement: OAuth error responses carry a human-readable description

Every OAuth error body produced by the token, revocation, sign-in and impersonation flows MUST carry, besides `error`, an `error_description` string (RFC 6749 §5.2) that names the failure class without revealing which credential, account or token state caused it. The `error` code values are unchanged. For `invalid_grant`, the description MUST be identical across unknown user, wrong password, inactive account and locked account at sign-in, unknown/expired/revoked/reused refresh token, and inactive account at refresh or code exchange.

#### Scenario: invalid_grant carries a non-enumerating description

- **WHEN** a sign-in fails for an unknown user and another fails for a locked account
- **THEN** both responses are HTTP 400 with the same `error` and the same `error_description`

#### Scenario: invalid_client carries a description

- **WHEN** a token request fails client authentication
- **THEN** the body is `{ "error": "invalid_client", "error_description": <string> }`

### Requirement: Client authentication follows the application's declared token endpoint auth method

Every `OAuthApplication` SHALL declare `tokenEndpointAuthMethod`, one of `NONE` or `CLIENT_SECRET_BASIC` (RFC 7591 §2 vocabulary), defaulting to `CLIENT_SECRET_BASIC`. The token endpoint and the revocation endpoint SHALL identify the client either from the HTTP Basic `Authorization` header (`client_id:client_secret`, RFC 6749 §2.3.1) or, when that header is absent, from the `client_id` form parameter with no secret (RFC 6749 §2.3.1, §3.2.1). A `client_secret` form parameter SHALL NOT be read. Authentication SHALL read the declared method of the application found by `code` = `client_id` BEFORE any secret comparison and SHALL decide only from it — the framework never infers the client type from what the request happens to carry:

- `NONE` (public client): the request MUST identify the client by the `client_id` form parameter and MUST NOT present a secret; a request for a `NONE` application that carries HTTP Basic credentials MUST be rejected with `invalid_client`. No secret comparison runs.
- `CLIENT_SECRET_BASIC` (confidential client): the request MUST carry HTTP Basic credentials whose secret matches the stored bcrypt hash; a request that identifies the client only by the `client_id` form parameter, a wrong secret, or a stored secret that is null MUST be rejected with `invalid_client`. These failures and an unknown `client_id` MUST be indistinguishable in body and timing (a dummy bcrypt comparison runs whenever there is no stored hash to compare).

A public client is identified, not authenticated: the guarantees of a code exchange by a public client come from PKCE S256 and the code binding (`oauth-authorization-code`), and those of its refresh token from rotation with family revocation (BR-OAUTH-REFRESHTOKEN-001), both unchanged.

#### Scenario: Public client exchanges a code without a secret

- **WHEN** `POST /api/o-auth/token` carries no `Authorization` header, `client_id=aurora` in the form body, `grant_type=authorization_code`, a valid code, its `redirect_uri` and a matching `code_verifier`, and the `aurora` application declares `NONE`
- **THEN** the response is HTTP 200 with `{ access_token, token_type: "Bearer", expires_in, refresh_token }`

#### Scenario: Public client refreshes without a secret

- **WHEN** `POST /api/o-auth/token` carries `client_id=aurora` in the form body, `grant_type=refresh_token` and a live refresh token issued to a client of `aurora`, which declares `NONE`
- **THEN** the response is HTTP 200 with a rotated pair

#### Scenario: Public client presenting Basic credentials is rejected

- **WHEN** a token request for an application that declares `NONE` carries an HTTP Basic `Authorization` header
- **THEN** the response is HTTP 401 with `error: "invalid_client"`
- **AND** no token is issued

#### Scenario: Confidential client still requires its secret

- **WHEN** a token request names an application that declares `CLIENT_SECRET_BASIC` only through the `client_id` form parameter, with no `Authorization` header
- **THEN** the response is HTTP 401 with `error: "invalid_client"`
- **AND** the body and timing are those of an unknown `client_id`

#### Scenario: Confidential client with a null stored secret fails authentication

- **WHEN** a token request presents valid-looking HTTP Basic credentials for an application that declares `CLIENT_SECRET_BASIC` but whose stored `secret` is null
- **THEN** the response is HTTP 401 with `error: "invalid_client"` (never an HTTP 500)
- **AND** the application is refused regardless of the presented secret; a dummy compare still runs

#### Scenario: Missing client identification

- **WHEN** a token request carries neither an `Authorization` header nor a `client_id` form parameter
- **THEN** the response is HTTP 401 with `error: "invalid_client"`
