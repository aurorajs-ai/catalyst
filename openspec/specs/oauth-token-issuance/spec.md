# oauth-token-issuance Specification

## Purpose
TBD - created by archiving change add-local-provider-oauth2-password-grant. Update Purpose after archive.

## Requirements

### Requirement: `POST /api/oauth/token` endpoint follows RFC 6749 strictly

The system MUST expose a single token endpoint at `POST /api/oauth/token` that conforms to RFC 6749 §4.3 (Resource Owner Password Credentials Grant), §6 (Refresh Token Grant), and §4.1 (Authorization Code Grant). The endpoint SHALL accept request bodies with `Content-Type: application/x-www-form-urlencoded` ONLY; requests with any other Content-Type MUST be rejected with HTTP 415. The endpoint SHALL authenticate the client via the `Authorization` header in the `Basic <base64(client_id:client_secret)>` form, where `client_id` is the `OAuthApplication.code` (RFC 6749 §2.2 — the application code IS the public client identifier) and `client_secret` is the `OAuthApplication.secret`; requests without this header or with malformed credentials MUST be rejected with HTTP 401 and body `{ "error": "invalid_client" }`.

The endpoint SHALL support exactly three values of the `grant_type` body parameter: `password`, `refresh_token`, and `authorization_code`. Any other value MUST be rejected with HTTP 400 and body `{ "error": "unsupported_grant_type" }`.

#### Scenario: Endpoint mounted at /api/oauth/token

- **WHEN** the application boots with `OAUTH_STRATEGY=local-provider`
- **THEN** an HTTP route `POST /api/oauth/token` is registered
- **AND** a `GET /.well-known/jwks.json` route is registered

#### Scenario: Wrong Content-Type rejected

- **WHEN** a client sends `POST /api/oauth/token` with `Content-Type: application/json`
- **THEN** the response is HTTP 415
- **AND** no token is issued

#### Scenario: Missing Basic auth rejected

- **WHEN** a client sends `POST /api/oauth/token` without an `Authorization` header
- **THEN** the response is HTTP 401 with body `{ "error": "invalid_client" }`

#### Scenario: Unknown application code rejected

- **WHEN** a client sends `POST /api/oauth/token` with `Authorization: Basic` carrying a `client_id` that does not match any `OAuthApplication.code`
- **THEN** the response is HTTP 401 with body `{ "error": "invalid_client" }`

#### Scenario: Wrong application secret rejected

- **WHEN** a client sends a `client_id` matching an existing `OAuthApplication.code` but a `client_secret` whose plaintext does not match the stored bcrypt hash
- **THEN** `bcrypt.compare` returns false and the response is HTTP 401 with body `{ "error": "invalid_client" }`
- **AND** the response is indistinguishable from the unknown-application-code case (no application-code enumeration)

#### Scenario: Application not authorized for the requested grant

- **WHEN** a client authenticates successfully (valid `code` + `secret`) but the application has NO linked `OAuthClient` whose `grantType` matches the requested `grant_type`
- **THEN** the response is HTTP 400 with body `{ "error": "unauthorized_client" }`

#### Scenario: Unknown grant_type rejected

- **WHEN** a client sends `grant_type=client_credentials` (or any other unsupported value)
- **THEN** the response is HTTP 400 with body `{ "error": "unsupported_grant_type" }`

#### Scenario: authorization_code grant is accepted and dispatched

- **WHEN** a client sends `grant_type=authorization_code` with valid Basic client auth
- **THEN** the request is NOT rejected with `unsupported_grant_type`
- **AND** it is dispatched to the authorization code exchange defined by the `oauth-authorization-code` capability

### Requirement: Password grant flow issues access + refresh tokens after verifying credentials

When `grant_type=password`, the endpoint MUST require body parameters `username` and `password`. Before verifying the resource owner, the handler SHALL authenticate the client and resolve its technical configuration:

1. Find the `OAuthApplication` whose `code` equals the Basic `client_id`. If none exists, reject with `invalid_client`.
2. Verify the Basic `client_secret` against the stored `OAuthApplication.secret` bcrypt hash using `bcrypt.compare`. On mismatch, reject with `invalid_client`. The not-found and mismatch cases MUST be indistinguishable to the caller (no application-code enumeration); a dummy comparison runs on the not-found path so timing does not reveal whether the code existed.
3. Resolve the `OAuthClient` linked to that application (via the `OAuthApplicationClient` M2M pivot) whose `grantType` is `PASSWORD`. Since `grantType` is single-valued, this MUST resolve to exactly one client: if none is linked, reject with `unauthorized_client`; if more than one is linked, the configuration is ambiguous and the server MUST fail with HTTP 500 (logged) rather than guess — it MUST NOT select by any heuristic.

The resolved `OAuthClient.id` is the technical client used for all downstream persistence. The handler SHALL then verify the credentials against the IAM user store by calling `ICredentialVerifier.verify(username, password)`. The verifier MUST return the `accountId` on success and `null` on any failure (user not found, password mismatch, account inactive, account locked), with the timing and lockout guarantees of the `iam-login-protection` capability. On verification failure the response MUST be HTTP 400 with body `{ "error": "invalid_grant", "error_description": <string> }`. The handler MUST NOT leak whether the username exists; "user not found", "wrong password", "inactive" and "locked" return the same response.

On success, the handler SHALL:

1. Generate the access-token row id and sign an access JWT whose claim set is the one defined by "JWT payload contains only minimal claims" (`sub` = accountId, `jti` = that row id, `client_id` and `aud` = the Basic `client_id`), RS256 with the configured private key.
2. Generate a refresh token as a cryptographically secure random URL-safe string of 64 characters.
3. Persist an `OAuthAccessToken` row with that id, its `expiresAt`, its `clientId` (the resolved `OAuthClient.id`) and `accountId`. The access JWT value MUST NOT be persisted.
4. Persist an `OAuthRefreshToken` row with the SHA-256 hex digest of the refresh token in `tokenHash`, a new `familyId`, its `expiresAt` (`<now + JWT_REFRESH_TTL_SECONDS>`), and `accessTokenId` (one-to-one to the access token). The raw refresh token MUST NOT be persisted.
5. Persist an `OAuthCredential` row with `grantType=PASSWORD`, `accountId`, `accessTokenId`, `refreshTokenId`, `ipAddress` from the request, and `userAgent` from the `User-Agent` header.
6. Return HTTP 200 with body `{ "access_token": "<jwt>", "token_type": "Bearer", "expires_in": <seconds>, "refresh_token": "<opaque>" }`.

#### Scenario: Successful password grant

- **WHEN** a request `POST /api/oauth/token` carries valid Basic auth (`client_id` = an existing `OAuthApplication.code`, `client_secret` = the plaintext whose bcrypt hash is stored as that application's secret), `grant_type=password`, `username=carlos`, `password=correct`, the application has a linked `OAuthClient` with `grantType=PASSWORD`, and the user exists with an active, unlocked account
- **THEN** the response is HTTP 200 with `{ access_token, token_type: "Bearer", expires_in, refresh_token }`
- **AND** a new row exists in `o_auth_access_token` for that account with `clientId` = the resolved `OAuthClient.id` and `id` equal to the JWT `jti`
- **AND** a new row exists in `o_auth_refresh_token` linked via one-to-one to the access token, whose `token_hash` is the SHA-256 hex of the returned `refresh_token`
- **AND** a new row exists in `o_auth_credential` with `grantType=PASSWORD`, the requester's IP and User-Agent

#### Scenario: Wrong client secret returns invalid_client via bcrypt.compare

- **WHEN** a request carries Basic auth whose `client_secret` plaintext does not match the stored bcrypt hash of the resolved `OAuthApplication`
- **THEN** `bcrypt.compare` returns false and the response is `invalid_client`
- **AND** the result is indistinguishable in error and timing from an unknown `client_id`

#### Scenario: Password mismatch returns invalid_grant

- **WHEN** a request carries valid client auth, `username=carlos`, `password=wrong`, and the user exists but the password does not match
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`
- **AND** no row is persisted in `o_auth_access_token`, `o_auth_refresh_token`, or `o_auth_credential`

#### Scenario: Unknown username returns invalid_grant (no user enumeration)

- **WHEN** a request carries valid client auth, `username=doesnotexist`, `password=anything`
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`
- **AND** the response is indistinguishable in body and timing from a password-mismatch case

#### Scenario: Inactive account returns invalid_grant

- **WHEN** the verified user has `account.isActive = false`
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`

#### Scenario: Application without a PASSWORD client rejected before credential check

- **WHEN** a request carries valid client auth for an application that has NO linked `OAuthClient` with `grantType=PASSWORD`
- **THEN** the response is HTTP 400 with `error: "unauthorized_client"`
- **AND** `ICredentialVerifier.verify` is NOT called (authorization fails before resource-owner verification)

#### Scenario: Ambiguous client configuration fails as a server error

- **WHEN** a request carries valid client auth for an application that has MORE than one linked `OAuthClient` with `grantType=PASSWORD`
- **THEN** the response is HTTP 500 (the misconfiguration is a server fault, not a client error)
- **AND** the server logs an error naming the application code and the ambiguous grant
- **AND** no client is selected by any heuristic and no token is issued

### Requirement: JWT payload contains only minimal claims

The issued access JWT MUST contain exactly these claims and no others (RFC 9068 §2.2, RFC 7519 §4.1): `sub` (account id, UUID string), `jti` (the id of the `OAuthAccessToken` row persisted for this token), `client_id` (the `OAuthApplication.code` that requested the token), `aud` (equal to `client_id`), `iss` (the single issuer value shared by the signer and every verifier), `iat`, `exp`. An impersonation token MUST additionally carry `act` (RFC 8693 §4.1), an object whose `sub` is the UUID string of the account that requested the impersonation, and no other extra claim; tokens issued by the `password`, `refresh_token`, and `authorization_code` grants MUST NOT carry `act`. The token MUST NOT carry `aci`, `scope`, `dPermissions`, `dApplicationCodes`, `dTenants`, `roles`, `email`, `username`, or any other denormalized account data. The JOSE header MUST be `{ alg: "RS256", typ: "at+jwt", kid: <the kid published by the JWKS endpoint> }`. The token MUST be signed with RS256 using the private key loaded from `OAUTH_PRIVATE_KEY_PATH`.

#### Scenario: JWT payload shape

- **WHEN** the password grant issues a token for `accountId="abc-123"` requested by application `HUB`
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
- **AND** tokens issued by the three grant flows still honor `JWT_ACCESS_TTL_SECONDS`

### Requirement: Refresh tokens are opaque random strings, not JWTs

The refresh token returned to the client MUST be a cryptographically secure URL-safe random string of exactly 64 characters. It MUST NOT be a JWT; consumers cannot decode it to extract claims. Validation is done exclusively via database lookup of its SHA-256 hex digest against the unique `OAuthRefreshToken.tokenHash` column; the raw value exists only in the issuance response.

#### Scenario: Refresh token shape

- **WHEN** the password grant succeeds and returns `refresh_token`
- **THEN** `refresh_token` is a 64-character URL-safe string (only `[A-Za-z0-9_-]`)
- **AND** attempting to decode it as a JWT fails

#### Scenario: Refresh tokens are unique per issuance

- **WHEN** two successful password grants run back-to-back for the same account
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

The system MUST persist exactly one `OAuthCredential` row per successful response from `POST /api/oauth/token`, and exactly one row per successful impersonation issued by the impersonation flow. The row MUST contain `grantType` (enum: `PASSWORD`, `REFRESH_TOKEN`, `AUTHORIZATION_CODE`, `IMPERSONATION`), `accountId` (the account the token acts as — the target account for an impersonation), `accessTokenId` (FK to the newly created access token), `refreshTokenId` (FK to the newly created refresh token, may be null if no refresh token was issued, and always null for `IMPERSONATION`), `impersonatorAccountId` (FK to the account that requested an impersonation; null for every other grant type), `ipAddress` (string, max 45 chars to fit IPv6), `userAgent` (string, max 255 chars, may be truncated). It MUST NOT contain `clientSecret`, `password`, `redirect`, or any other sensitive data. A failed token issuance (any HTTP 400/401 response) and a refused impersonation MUST NOT persist an `OAuthCredential` row.

The write contract of this audit row MUST be typed, not untyped: the credential write payload SHALL
be declared with the aggregate's canonical create-input type, so `grantType` is bound to
`OAuthCredentialGrantTypeEnum` and every writer must name one of its members. A value outside the
enum — a misspelling included — SHALL fail at compile time instead of at persistence time
(implements the compile-time half of `BR-OAUTH-CREDENTIAL-003`, whose row shape is unchanged). This
obligation covers every writer of the aggregate: the three grants and the impersonation flow.

#### Scenario: Successful issuance persists Credential row

- **WHEN** a password grant succeeds
- **THEN** a single row exists in `o_auth_credential` with `grantType=PASSWORD`, matching `accountId`, FK to the new access and refresh tokens, a null `impersonatorAccountId`, the requester's IP, and the User-Agent header truncated to 255 chars

#### Scenario: Successful impersonation persists Credential row

- **WHEN** an impersonation succeeds
- **THEN** a single row exists in `o_auth_credential` with `grantType=IMPERSONATION`, `accountId` set to the target account, `impersonatorAccountId` set to the requesting account, FK to the new access token, a null `refreshTokenId`, the requester's IP, and the User-Agent header truncated to 255 chars

#### Scenario: Failed issuance does NOT persist Credential row

- **WHEN** the password grant fails with `invalid_grant`
- **THEN** no new row exists in `o_auth_credential` for that attempt

#### Scenario: Refused impersonation does NOT persist Credential row

- **WHEN** an impersonation request is refused by any veto or authorization check
- **THEN** no new row exists in `o_auth_credential` for that attempt

#### Scenario: Credential row does not contain client_secret or password

- **WHEN** any `OAuthCredential` row is inspected
- **THEN** no column or field contains the plaintext `client_secret` or `password` from the request body

#### Scenario: The credential write payload is typed

- **WHEN** the credential write service and its four callers are inspected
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

All three grant flows — `password`, `authorization_code`, and `refresh_token` — SHALL refresh the issuing account's denormalized `dPermissions` snapshot at the point where they load the account, by requesting the refresh from the cross-BC account loader (`IAccountLoader.loadById(accountId, { refreshPermissions: true })`). This closes the staleness window so that a login and every access-token renewal re-materialize the account's effective permissions from its current roles → permissions.

This requirement adds a refresh side-effect at the existing account-load step; it does NOT change any existing grant validation, the token response shape (`{ access_token, token_type, expires_in, refresh_token }`), or the JWT claim set defined by "JWT payload contains only minimal claims" (identity only, no permission data). The single-use code, code-expiry, clientId/redirect_uri binding, and PKCE S256 invariants of the authorization_code grant (BR-OAUTH-AUTHCODE-001 … 005) are unaffected — the refresh is layered AFTER the account is confirmed loadable and active, and per the account-loader spec it is fail-soft, so it can never turn a successful issuance into a failure.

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

When `grant_type=refresh_token`, the endpoint MUST require the body parameter `refresh_token`. Before processing the token, the handler SHALL authenticate the client application:

1. Find the `OAuthApplication` by `code`; not found → `invalid_client`.
2. Verify `client_secret` against the stored bcrypt hash using `bcrypt.compare`; mismatch → `invalid_client` (indistinguishable from not-found; dummy compare runs on not-found path for timing equivalence).

No `OAuthClient` of a particular `grantType` is resolved: the refresh token is bound to the client that issued it (RFC 6749 §6, §10.4). After the refresh row and its paired access row are loaded, the issuing client of that access row MUST belong to the authenticated application; otherwise the response is `unauthorized_client`, before any rotation.

The handler SHALL then look up the `OAuthRefreshToken` row by the SHA-256 hex digest of the presented value (`tokenHash`). A missing or expired row MUST yield HTTP 400 `invalid_grant`. A row that is already revoked is a **reuse**: the handler MUST revoke every refresh token of that row's `familyId` and every access token paired with them, then respond `invalid_grant` (implements the new rule on refresh-token rotation in `o-auth/refresh-token`). The handler MUST reject with `invalid_grant` when the paired access row is missing or already revoked (account-wide revocation revokes access rows before refresh rows, so a live refresh row can briefly point at a revoked access row), and when the bound account is missing or inactive.

Rotation MUST be atomic per row: the old refresh token is revoked by a conditional update that succeeds only while the row is still unrevoked; when that update affects zero rows (a concurrent request rotated it first) the request MUST be rejected with `invalid_grant` and MUST NOT issue tokens nor revoke the family. Successful refresh MUST:

1. Revoke the old `OAuthRefreshToken` through the conditional update (single-use refresh tokens per RFC 6819 §5.2.2.3).
2. Mark the associated old `OAuthAccessToken` as `isRevoked=true`.
3. Issue a new access JWT and a new opaque refresh token following the same procedure as the password grant; the new refresh row inherits the old row's `familyId`.
4. Persist new `OAuthAccessToken` (with `clientId` = the issuing `OAuthClient.id` of the old pair), `OAuthRefreshToken`, and `OAuthCredential` rows. The `OAuthCredential.grantType` MUST be `REFRESH_TOKEN`.
5. Return HTTP 200 with the new pair.

#### Scenario: Successful refresh

- **WHEN** a request carries valid client auth (the application owns the client that issued the token), `grant_type=refresh_token` with a valid, non-expired, non-revoked `refresh_token` of an active account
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

- **WHEN** a request carries valid client auth and a `refresh_token` whose row has `isRevoked=true`
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`
- **AND** no new tokens are issued
- **AND** every refresh and access token of that row's family is revoked (reuse detection)

#### Scenario: Refresh for an inactive account rejected

- **WHEN** a request presents a valid refresh token whose account has `isActive=false`
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`
- **AND** no new tokens are issued and the presented row is not rotated

#### Scenario: Refresh with expired token rejected

- **WHEN** a request carries valid client auth and a `refresh_token` whose `expiresAt` is in the past
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`

#### Scenario: Refresh with unknown token rejected

- **WHEN** a request carries valid client auth and a `refresh_token` whose SHA-256 digest matches no row
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`

#### Scenario: Refresh with a revoked paired access row rejected

- **GIVEN** a live refresh token whose paired access row is already `isRevoked=true`
- **WHEN** a request presents that refresh token
- **THEN** the response is HTTP 400 with `error: "invalid_grant"`
- **AND** the presented row is not rotated and no new tokens are issued

#### Scenario: Refresh token issued to another application rejected

- **WHEN** a request carries valid client auth for an application that does NOT own the client recorded on the paired access row
- **THEN** the response is HTTP 400 with `error: "unauthorized_client"`
- **AND** no row is rotated and no new tokens are issued

### Requirement: OAuth error responses carry a human-readable description

Every OAuth error body produced by the token, revocation, session and impersonation flows MUST carry, besides `error`, an `error_description` string (RFC 6749 §5.2) that names the failure class without revealing which credential, account or token state caused it. The `error` code values are unchanged. For `invalid_grant`, the description MUST be identical across unknown user, wrong password, inactive account, locked account, unknown/expired/revoked/reused refresh token, and inactive account at refresh or code exchange.

#### Scenario: invalid_grant carries a non-enumerating description

- **WHEN** a password grant fails for an unknown user and another fails for a locked account
- **THEN** both responses are HTTP 400 with the same `error` and the same `error_description`

#### Scenario: invalid_client carries a description

- **WHEN** a token request fails client authentication
- **THEN** the body is `{ "error": "invalid_client", "error_description": <string> }`
