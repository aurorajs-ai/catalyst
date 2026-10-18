## MODIFIED Requirements

### Requirement: `POST /api/oauth/token` endpoint follows RFC 6749 strictly

The system MUST expose a single token endpoint at `POST /api/o-auth/token` that conforms to RFC 6749 §6 (Refresh Token Grant), §4.1 (Authorization Code Grant) and §4.4 (Client Credentials Grant). The endpoint SHALL accept request bodies with `Content-Type: application/x-www-form-urlencoded` ONLY; requests with any other Content-Type MUST be rejected with HTTP 415. The endpoint SHALL identify and authenticate the client as defined by "Client authentication follows the application's declared token endpoint auth method", where `client_id` is the `OAuthApplication.code` (RFC 6749 §2.2 — the application code IS the public client identifier); requests with no client identification, malformed credentials or failed authentication MUST be rejected with HTTP 401 and body `{ "error": "invalid_client" }`. When the rejected request authenticated through the HTTP `Authorization` header, the 401 response MUST carry a `WWW-Authenticate` header with the `Basic` scheme (RFC 6749 §5.2); a request that identified the client only by the `client_id` form parameter MUST NOT receive that header.

The endpoint SHALL support exactly three values of the `grant_type` body parameter: `refresh_token`, `authorization_code` and `client_credentials`. Any other value — `password` included — MUST be rejected with HTTP 400 and body `{ "error": "unsupported_grant_type" }`.

An `OAuthClient` with `isActive = false` MUST be treated exactly as if it did not exist, in every grant: it is discarded before the application's clients are counted for the requested grant, so an application whose only client for that grant is inactive is refused as `unauthorized_client`, and an inactive client next to an active one of the same grant never makes the selection ambiguous. A refresh token whose issuing client is inactive is refused exactly like one whose issuing client does not belong to the authenticated application. The rule also reaches RP-initiated logout (`GET /o-auth/logout`), which resolves the application's `AUTHORIZATION_CODE` client: the hub session is still revoked and its cookie cleared before the refusal.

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
- **AND** the response carries no `WWW-Authenticate` header

#### Scenario: Unknown application code rejected

- **WHEN** a client sends `POST /api/o-auth/token` with `Authorization: Basic` carrying a `client_id` that does not match any `OAuthApplication.code`
- **THEN** the response is HTTP 401 with body `{ "error": "invalid_client" }`
- **AND** the response carries a `WWW-Authenticate` header whose scheme is `Basic`

#### Scenario: Wrong application secret rejected

- **WHEN** a client sends a `client_id` matching an existing `CLIENT_SECRET_BASIC` application but a `client_secret` whose plaintext does not match the stored bcrypt hash
- **THEN** `bcrypt.compare` returns false and the response is HTTP 401 with body `{ "error": "invalid_client" }`
- **AND** the response is indistinguishable from the unknown-application-code case (no application-code enumeration), `WWW-Authenticate` header included

#### Scenario: Application not authorized for the requested grant

- **WHEN** a client authenticates successfully but the application has NO linked `OAuthClient` whose `grantType` matches the requested `grant_type`
- **THEN** the response is HTTP 400 with body `{ "error": "unauthorized_client" }`

#### Scenario: Inactive client is treated as nonexistent for authorization_code

- **GIVEN** an authenticated application whose only `AUTHORIZATION_CODE` client has `isActive = false`
- **WHEN** it sends `grant_type=authorization_code` with an otherwise valid code
- **THEN** the response is HTTP 400 with body `{ "error": "unauthorized_client" }`, the same as an application with no such client
- **AND** the code is not consumed and no token is issued

#### Scenario: Inactive client is treated as nonexistent at logout

- **GIVEN** an application whose only `AUTHORIZATION_CODE` client has `isActive = false` and a user holding a hub session
- **WHEN** the user's browser requests `GET /o-auth/logout` for that application
- **THEN** the hub session is revoked and the session cookie is cleared
- **AND** the response is HTTP 400 with body `{ "error": "unauthorized_client" }` instead of the redirect, the same 400 status an unknown `client_id` gets (whose body is `invalid_request`)

#### Scenario: Inactive issuing client is treated as unknown for refresh_token

- **GIVEN** a refresh token whose issuing client now has `isActive = false`
- **WHEN** the authenticated application sends `grant_type=refresh_token` with it
- **THEN** the response is HTTP 400 with body `{ "error": "unauthorized_client" }`, the same as for an issuing client that does not belong to the application
- **AND** nothing is rotated or revoked and no token is issued

#### Scenario: Inactive client next to an active one is not ambiguous

- **GIVEN** an application with one active and one inactive client of the same grant
- **WHEN** a request for that grant is processed
- **THEN** the active client is selected and the response is not HTTP 500

#### Scenario: Unknown grant_type rejected

- **WHEN** a client sends `grant_type=urn:ietf:params:oauth:grant-type:device_code` (or any other unsupported value)
- **THEN** the response is HTTP 400 with body `{ "error": "unsupported_grant_type" }`

#### Scenario: Password grant is unsupported

- **WHEN** a client sends `grant_type=password` with `username` and `password`
- **THEN** the response is HTTP 400 with body `{ "error": "unsupported_grant_type" }`
- **AND** no credential verification runs and no token is issued

#### Scenario: authorization_code grant is accepted and dispatched

- **WHEN** a client sends `grant_type=authorization_code` with valid client authentication
- **THEN** the request is NOT rejected with `unsupported_grant_type`
- **AND** it is dispatched to the authorization code exchange defined by the `oauth-authorization-code` capability

#### Scenario: client_credentials grant is accepted and dispatched

- **WHEN** a client sends `grant_type=client_credentials` with valid client authentication
- **THEN** the request is NOT rejected with `unsupported_grant_type`
- **AND** it is processed as defined by "Client credentials grant issues an access token for the client's service account"

### Requirement: JWT payload contains only minimal claims

The issued access JWT MUST contain exactly these claims and no others (RFC 9068 §2.2, RFC 7519 §4.1): `sub` (account id, UUID string), `jti` (the id of the `OAuthAccessToken` row persisted for this token), `client_id` (the `OAuthApplication.code` that requested the token), `aud` (equal to `client_id`), `iss` (the single issuer value shared by the signer and every verifier), `iat`, `exp`. An impersonation token MUST additionally carry `act` (RFC 8693 §4.1), an object whose `sub` is the UUID string of the account that requested the impersonation, and no other extra claim; tokens issued by the `refresh_token`, `authorization_code` and `client_credentials` grants MUST NOT carry `act`. For a `client_credentials` token, `sub` is the id of the client's SERVICE account. The token MUST NOT carry `aci`, `scope`, `dPermissions`, `dApplicationCodes`, `dTenants`, `roles`, `email`, `username`, or any other denormalized account data. The JOSE header MUST be `{ alg: "RS256", typ: "at+jwt", kid: <the kid published by the JWKS endpoint> }`. The token MUST be signed with RS256 using the private key loaded from `OAUTH_PRIVATE_KEY_PATH`.

#### Scenario: JWT payload shape

- **WHEN** the authorization code grant issues a token for `accountId="abc-123"` requested by application `HUB`
- **THEN** the decoded payload has exactly the keys `sub`, `jti`, `client_id`, `aud`, `iss`, `iat`, `exp`
- **AND** `sub` is `"abc-123"`, `client_id` and `aud` are `"HUB"`, and `jti` is the id of the persisted `o_auth_access_token` row

#### Scenario: Client credentials JWT payload shape

- **WHEN** the client credentials grant issues a token to application `IAG7` whose SERVICE account is `"svc-42"`
- **THEN** the decoded payload has exactly the keys `sub`, `jti`, `client_id`, `aud`, `iss`, `iat`, `exp`
- **AND** `sub` is `"svc-42"`, `client_id` and `aud` are `"IAG7"`, and there is no `act` claim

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

### Requirement: `OAuthCredential` aggregate logs every successful token issuance

The system MUST persist exactly one `OAuthCredential` row per successful response from `POST /api/o-auth/token`, and exactly one row per successful impersonation issued by the impersonation flow. The row MUST contain `grantType` (enum: `PASSWORD`, `REFRESH_TOKEN`, `AUTHORIZATION_CODE`, `IMPERSONATION`, `CLIENT_CREDENTIALS`; `PASSWORD` is kept only so audit rows written before the grant was removed stay readable, and no writer emits it), `accountId` (the account the token acts as — the target account for an impersonation, the SERVICE account for a client credentials issuance), `accessTokenId` (FK to the newly created access token), `refreshTokenId` (FK to the newly created refresh token, may be null if no refresh token was issued, and always null for `IMPERSONATION` and `CLIENT_CREDENTIALS`), `impersonatorAccountId` (FK to the account that requested an impersonation; null for every other grant type), `ipAddress` (string, max 45 chars to fit IPv6), `userAgent` (string, max 255 chars, may be truncated). It MUST NOT contain `clientSecret`, `password`, `redirect`, or any other sensitive data. A failed token issuance (any HTTP 400/401/500/503 response) and a refused impersonation MUST NOT persist an `OAuthCredential` row.

The write contract of this audit row MUST be typed, not untyped: the credential write payload SHALL
be declared with the aggregate's canonical create-input type, so `grantType` is bound to
`OAuthCredentialGrantTypeEnum` and every writer must name one of its members. A value outside the
enum — a misspelling included — SHALL fail at compile time instead of at persistence time
(implements the compile-time half of `BR-OAUTH-CREDENTIAL-003`, whose row shape is unchanged). This
obligation covers every writer of the aggregate: the three grants and the impersonation flow.

#### Scenario: Successful issuance persists Credential row

- **WHEN** an authorization code exchange succeeds
- **THEN** a single row exists in `o_auth_credential` with `grantType=AUTHORIZATION_CODE`, matching `accountId`, FK to the new access and refresh tokens, a null `impersonatorAccountId`, the requester's IP, and the User-Agent header truncated to 255 chars

#### Scenario: Successful client credentials issuance persists Credential row

- **WHEN** a client credentials issuance succeeds
- **THEN** a single row exists in `o_auth_credential` with `grantType=CLIENT_CREDENTIALS`, `accountId` set to the SERVICE account, FK to the new access token, a null `refreshTokenId`, a null `impersonatorAccountId`, the requester's IP, and the User-Agent header truncated to 255 chars

#### Scenario: Successful impersonation persists Credential row

- **WHEN** an impersonation succeeds
- **THEN** a single row exists in `o_auth_credential` with `grantType=IMPERSONATION`, `accountId` set to the target account, `impersonatorAccountId` set to the requesting account, FK to the new access token, a null `refreshTokenId`, the requester's IP, and the User-Agent header truncated to 255 chars

#### Scenario: Failed issuance does NOT persist Credential row

- **WHEN** a code exchange fails with `invalid_grant`, or a client credentials request fails with `invalid_client` or `unauthorized_client`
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

- **WHEN** the credential write service and its four callers are inspected
- **THEN** the payload parameter carries the aggregate's canonical create-input type, not `any`
- **AND** every caller passes a named member of `OAuthCredentialGrantTypeEnum`

#### Scenario: An invalid grant type does not compile

- **WHEN** a writer is changed to pass a grant type value outside the enum, such as a misspelled
  `'IMPERSONATON'`
- **THEN** the TypeScript build fails

### Requirement: Every token issuance refreshes the account's `dPermissions` snapshot

The three grant flows — `authorization_code`, `refresh_token` and `client_credentials` — SHALL refresh the issuing account's denormalized `dPermissions` snapshot at the point where they load the account, by requesting the refresh from the cross-BC account loader (`IAccountLoader`, with `refreshPermissions: true`). This closes the staleness window so that a login, every access-token renewal and every client credentials issuance re-materialize the account's effective permissions from its current roles → permissions (implements BR-IAM-ACCOUNT-007).

This requirement adds a refresh side-effect at the existing account-load step; it does NOT change any existing grant validation, the token response shape of each grant, or the JWT claim set defined by "JWT payload contains only minimal claims" (identity only, no permission data). The single-use code, code-expiry, clientId/redirect_uri binding, and PKCE S256 invariants of the authorization_code grant (BR-OAUTH-AUTHCODE-001 … 004 and the successor of BR-OAUTH-AUTHCODE-005) are unaffected — the refresh is layered AFTER the account is confirmed loadable and active, and per the account-loader spec it is fail-soft, so it can never turn a successful issuance into a failure.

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

#### Scenario: Client credentials grant refreshes permissions at issuance

- **WHEN** a valid `grant_type=client_credentials` request resolves the client's SERVICE account
- **THEN** that account is loaded with `refreshPermissions: true` and `refreshTenants: true` before the access token is signed
- **AND** a permission granted to one of its roles after its previous issuance is effective for the new token

#### Scenario: Permission refresh failure never blocks token issuance

- **WHEN** any grant flow issues tokens and the loader's permission recompute fails internally
- **THEN** token issuance still succeeds with the account's stored `dPermissions`
- **AND** the failure does not surface as an OAuth error to the client

## ADDED Requirements

### Requirement: Client credentials grant issues an access token for the client's service account

When `grant_type=client_credentials`, the endpoint SHALL authenticate the client as defined by "Client authentication follows the application's declared token endpoint auth method" and resolve the application's unique `OAuthClient` of grant type `CLIENT_CREDENTIALS` (zero → `unauthorized_client`; more than one → HTTP 500). Only confidential clients MAY use this grant (RFC 6749 §4.4): an application that declares `tokenEndpointAuthMethod = NONE` MUST be refused with HTTP 400 `unauthorized_client`, decided from the declared method, never from what the request carries. An inactive `CLIENT_CREDENTIALS` client counts as absent. A `scope` parameter MUST be accepted and ignored. No other body parameter is required.

The token SHALL act as the client's SERVICE account: the single `IamAccount` with `type = SERVICE`, `isActive = true` and `clientId` equal to the resolved `CLIENT_CREDENTIALS` client. The resolution MUST be reached through the cross-BC account loader port, never by o-auth reading IAM directly (HR-PORTS-001, HR-BRIDGES-003). When no such account exists the response MUST be HTTP 400 `unauthorized_client`; when more than one exists the response MUST be HTTP 500 and no account is picked (server misconfiguration). The resolved account MUST be loaded with the issuance refresh of `dPermissions` and `dTenants` (BR-IAM-ACCOUNT-007, BR-IAM-ACCOUNT-004), and an account that turns out missing or inactive at that load MUST receive no token, with the same `unauthorized_client` response (extends BR-OAUTH-ACCESSTOKEN-006).

A successful issuance MUST:

1. Sign one access JWT with `sub` = the SERVICE account id, `client_id`/`aud` = the application code, and the lifetime of `JWT_ACCESS_TTL_SECONDS`.
2. Persist one `OAuthAccessToken` row with `clientId` = the resolved `CLIENT_CREDENTIALS` client id and `accountId` = the SERVICE account id (so the bearer guard's row-to-`sub` check accepts it).
3. Persist one `OAuthCredential` row as defined by "`OAuthCredential` aggregate logs every successful token issuance".
4. Issue NO refresh token and persist no `OAuthRefreshToken` row (RFC 6749 §4.4.3).
5. Return HTTP 200 with body `{ access_token, token_type: "Bearer", expires_in }` and no `refresh_token` key.

The issued token SHALL authenticate and authorize exactly like a token of any other account: the bearer guard validates it against its row on every request (BR-OAUTH-ACCESSTOKEN-003) and `@Auth` grants or denies by the SERVICE account's `dPermissions`. A SERVICE account with no linked user MUST be accepted as a principal.

When the active `OAUTH_STRATEGY` disables token issuance, the grant MUST answer a typed HTTP 503 refusal and persist nothing; a genuine signing failure MUST NOT be reported as that refusal.

#### Scenario: Confidential client obtains an access token

- **GIVEN** an application `IAG7` declaring `CLIENT_SECRET_BASIC`, linked to an `OAuthClient` of grant type `CLIENT_CREDENTIALS`, and one active SERVICE account on that client
- **WHEN** `POST /api/o-auth/token` carries `Authorization: Basic base64(IAG7:<secret>)` and `grant_type=client_credentials`
- **THEN** the response is HTTP 200 with `token_type: "Bearer"`, a positive `expires_in` and an `access_token`
- **AND** the body has no `refresh_token` key
- **AND** no `o_auth_refresh_token` row is created

#### Scenario: The token acts as the service account on a protected endpoint

- **GIVEN** a client credentials token whose SERVICE account holds, through its roles, the permission an `@Auth`-protected endpoint requires
- **WHEN** that endpoint is called with `Authorization: Bearer <access_token>`
- **THEN** the request is processed and the principal is the SERVICE account
- **AND** the same token is refused by the permissions guard, with HTTP 401 and body `{ statusCode: 403, error: 'Forbidden' }`, by an endpoint whose permission the account does not hold
- **AND** this status is pre-existing `AuthorizationPermissionsGuard` behaviour outside this change; moving the guard to HTTP 403 is tracked as Backlog task T-285

#### Scenario: Wrong secret and unknown client are indistinguishable

- **WHEN** one client credentials request presents a wrong secret for `IAG7` and another presents an unknown `client_id`
- **THEN** both responses are HTTP 401 with the same body `{ "error": "invalid_client", "error_description": <same string> }` and a `WWW-Authenticate: Basic` header
- **AND** no token, access-token row or credential row is created

#### Scenario: Application without a client credentials client is refused

- **WHEN** a correctly authenticated application with no linked `OAuthClient` of grant type `CLIENT_CREDENTIALS` requests `grant_type=client_credentials`
- **THEN** the response is HTTP 400 with `error: "unauthorized_client"`

#### Scenario: Inactive client credentials client is refused

- **GIVEN** an application whose only `CLIENT_CREDENTIALS` client has `isActive = false`, with an active SERVICE account linked to it
- **WHEN** the application authenticates and requests `grant_type=client_credentials`
- **THEN** the response is HTTP 400 with `error: "unauthorized_client"`
- **AND** no token is signed and no access-token or credential row is written

#### Scenario: Public client is refused

- **WHEN** an application declaring `NONE` sends `grant_type=client_credentials` identified only by the `client_id` form parameter
- **THEN** the response is HTTP 400 with `error: "unauthorized_client"`
- **AND** no token is issued

#### Scenario: No active service account on the client

- **WHEN** the resolved `CLIENT_CREDENTIALS` client has no SERVICE account, or only inactive ones, or only accounts of type `USER`
- **THEN** the response is HTTP 400 with `error: "unauthorized_client"`
- **AND** no token is issued

#### Scenario: Ambiguous service account configuration fails closed

- **WHEN** the resolved `CLIENT_CREDENTIALS` client has two active SERVICE accounts
- **THEN** the response is HTTP 500
- **AND** no token is issued and no account is picked

#### Scenario: Service account deactivated during issuance

- **WHEN** the SERVICE account is found active but the issuance load returns it inactive or missing
- **THEN** the response is HTTP 400 with `error: "unauthorized_client"`
- **AND** no token is signed and no row is written

#### Scenario: Scope parameter is ignored

- **WHEN** a valid client credentials request also carries `scope=invoices:read`
- **THEN** the response is the same HTTP 200 token response, with no `scope` in the body or in the JWT

#### Scenario: Token issuance disabled by the authentication mode

- **WHEN** a valid client credentials request arrives while `OAUTH_STRATEGY` disables token issuance
- **THEN** the response is HTTP 503 with a typed error body
- **AND** no access-token or credential row is written
