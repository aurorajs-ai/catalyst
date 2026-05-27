## MODIFIED Requirements

### Requirement: `POST /api/oauth/token` endpoint follows RFC 6749 strictly

The system MUST expose a single token endpoint at `POST /api/oauth/token` that conforms to RFC 6749 §4.3 (Resource Owner Password Credentials Grant) and §6 (Refresh Token Grant). The endpoint SHALL accept request bodies with `Content-Type: application/x-www-form-urlencoded` ONLY; requests with any other Content-Type MUST be rejected with HTTP 415. The endpoint SHALL authenticate the client via the `Authorization` header in the `Basic <base64(client_id:client_secret)>` form, where `client_id` is the `OAuthApplication.code` (RFC 6749 §2.2 — the application code IS the public client identifier) and `client_secret` is the `OAuthApplication.secret`; requests without this header or with malformed credentials MUST be rejected with HTTP 401 and body `{ "error": "invalid_client" }`.

The endpoint SHALL support exactly two values of the `grant_type` body parameter in this phase: `password` and `refresh_token`. Any other value MUST be rejected with HTTP 400 and body `{ "error": "unsupported_grant_type" }`.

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

- **WHEN** a client sends a `client_id` matching an existing `OAuthApplication.code` but a `client_secret` that does not match that application's `secret`
- **THEN** the response is HTTP 401 with body `{ "error": "invalid_client" }`
- **AND** the response is indistinguishable from the unknown-application-code case (no application-code enumeration)

#### Scenario: Application not authorized for the requested grant

- **WHEN** a client authenticates successfully (valid `code` + `secret`) but the application has NO linked `OAuthClient` whose `grantType` matches the requested `grant_type`
- **THEN** the response is HTTP 400 with body `{ "error": "unauthorized_client" }`

#### Scenario: Unknown grant_type rejected

- **WHEN** a client sends `grant_type=authorization_code` (or any other unsupported value)
- **THEN** the response is HTTP 400 with body `{ "error": "unsupported_grant_type" }`

### Requirement: Password grant flow issues access + refresh tokens after verifying credentials

When `grant_type=password`, the endpoint MUST require body parameters `username` and `password`. Before verifying the resource owner, the handler SHALL authenticate the client and resolve its technical configuration:

1. Find the `OAuthApplication` whose `code` equals the Basic `client_id`. If none exists, reject with `invalid_client`.
2. Verify the Basic `client_secret` against `OAuthApplication.secret` using a timing-safe comparison. On mismatch, reject with `invalid_client`. The not-found and mismatch cases MUST be indistinguishable to the caller (no application-code enumeration).
3. Resolve the `OAuthClient` linked to that application (via the `OAuthApplicationClient` M2M pivot) whose `grantType` is `PASSWORD`. Since `grantType` is single-valued, this MUST resolve to exactly one client: if none is linked, reject with `unauthorized_client`; if more than one is linked, the configuration is ambiguous and the server MUST fail with HTTP 500 (logged) rather than guess — it MUST NOT select by any heuristic.

The resolved `OAuthClient.id` is the technical client used for all downstream persistence. The handler SHALL then verify the credentials against the IAM user store by calling `ICredentialVerifier.verify(username, password)`. The verifier MUST return the `accountId` on success and `null` on any failure (user not found, password mismatch, account inactive). On verification failure the response MUST be HTTP 400 with body `{ "error": "invalid_grant" }`. The handler MUST NOT leak whether the username exists; both "user not found" and "wrong password" return the same response.

On success, the handler SHALL:

1. Sign an access JWT with payload `{ aci: accountId, iss: "Aurora Catalyst", iat: <now>, exp: <now + JWT_ACCESS_TTL_SECONDS> }` using RS256 and the configured private key.
2. Generate a refresh token as a cryptographically secure random URL-safe string of 64 characters.
3. Persist an `OAuthAccessToken` row with the JWT, its `expiresAt`, and its `clientId` (the resolved `OAuthClient.id`) + `accountId`.
4. Persist an `OAuthRefreshToken` row with the random token, its `expiresAt` (`<now + JWT_REFRESH_TTL_SECONDS>`), and `accessTokenId` (one-to-one to the access token).
5. Persist an `OAuthCredential` row with `grantType=PASSWORD`, `accountId`, `accessTokenId`, `refreshTokenId`, `ipAddress` from the request, and `userAgent` from the `User-Agent` header.
6. Return HTTP 200 with body `{ "access_token": "<jwt>", "token_type": "Bearer", "expires_in": <seconds>, "refresh_token": "<opaque>" }`.

#### Scenario: Successful password grant

- **WHEN** a request `POST /api/oauth/token` carries valid Basic auth (`client_id` = an existing `OAuthApplication.code`, `client_secret` = that application's secret), `grant_type=password`, `username=carlos`, `password=correct`, the application has a linked `OAuthClient` with `grantType=PASSWORD`, and the user exists with an active account
- **THEN** the response is HTTP 200 with `{ access_token, token_type: "Bearer", expires_in, refresh_token }`
- **AND** a new row exists in `o_auth_access_token` for that account with `clientId` = the resolved `OAuthClient.id`
- **AND** a new row exists in `o_auth_refresh_token` linked via one-to-one to the access token
- **AND** a new row exists in `o_auth_credential` with `grantType=PASSWORD`, the requester's IP and User-Agent

#### Scenario: Password mismatch returns invalid_grant

- **WHEN** a request carries valid client auth, `username=carlos`, `password=wrong`, and the user exists but the password does not match
- **THEN** the response is HTTP 400 with body `{ "error": "invalid_grant" }`
- **AND** no row is persisted in `o_auth_access_token`, `o_auth_refresh_token`, or `o_auth_credential`

#### Scenario: Unknown username returns invalid_grant (no user enumeration)

- **WHEN** a request carries valid client auth, `username=doesnotexist`, `password=anything`
- **THEN** the response is HTTP 400 with body `{ "error": "invalid_grant" }`
- **AND** the response is indistinguishable in body and timing from a password-mismatch case

#### Scenario: Inactive account returns invalid_grant

- **WHEN** the verified user has `account.isActive = false`
- **THEN** the response is HTTP 400 with body `{ "error": "invalid_grant" }`

#### Scenario: Application without a PASSWORD client rejected before credential check

- **WHEN** a request carries valid client auth for an application that has NO linked `OAuthClient` with `grantType=PASSWORD`
- **THEN** the response is HTTP 400 with body `{ "error": "unauthorized_client" }`
- **AND** `ICredentialVerifier.verify` is NOT called (authorization fails before resource-owner verification)

#### Scenario: Ambiguous client configuration fails as a server error

- **WHEN** a request carries valid client auth for an application that has MORE than one linked `OAuthClient` with `grantType=PASSWORD`
- **THEN** the response is HTTP 500 (the misconfiguration is a server fault, not a client error)
- **AND** the server logs an error naming the application code and the ambiguous grant
- **AND** no client is selected by any heuristic and no token is issued

### Requirement: Refresh token grant flow rotates the refresh token

When `grant_type=refresh_token`, the endpoint MUST require the body parameter `refresh_token`. Before processing the token, the handler SHALL authenticate the client and resolve its technical configuration with the SAME two-phase procedure as the password grant, except the resolved `OAuthClient` MUST have `grantType=REFRESH_TOKEN`:

1. Find the `OAuthApplication` by `code`; not found → `invalid_client`.
2. Timing-safe compare against `OAuthApplication.secret`; mismatch → `invalid_client` (indistinguishable from not-found).
3. Resolve the linked `OAuthClient` with `grantType=REFRESH_TOKEN`; none → `unauthorized_client`; exactly one → use it; multiple → ambiguous configuration, HTTP 500 (logged), never a heuristic pick.

The handler SHALL then look up the `OAuthRefreshToken` row by its `token` value. The lookup MUST return null when the token does not exist, is revoked, or is past its `expiresAt`; in all three cases the response MUST be HTTP 400 with body `{ "error": "invalid_grant" }`. Successful refresh MUST:

1. Mark the old `OAuthRefreshToken` as `isRevoked=true` (rotation; single-use refresh tokens per RFC 6819 §5.2.2.3).
2. Mark the associated old `OAuthAccessToken` as `isRevoked=true`.
3. Issue a new access JWT and a new opaque refresh token following the same procedure as the password grant.
4. Persist new `OAuthAccessToken` (with `clientId` = the resolved `OAuthClient.id`), `OAuthRefreshToken`, and `OAuthCredential` rows. The `OAuthCredential.grantType` MUST be `REFRESH_TOKEN`.
5. Return HTTP 200 with the new pair.

#### Scenario: Successful refresh

- **WHEN** a request carries valid client auth (application with a linked `REFRESH_TOKEN` client), `grant_type=refresh_token` with a valid, non-expired, non-revoked `refresh_token`
- **THEN** the response is HTTP 200 with new `access_token` and new `refresh_token`
- **AND** the old `OAuthRefreshToken` row is updated to `isRevoked=true`
- **AND** the old `OAuthAccessToken` row is updated to `isRevoked=true`
- **AND** a new `OAuthCredential` row exists with `grantType=REFRESH_TOKEN`

#### Scenario: Refresh with revoked token rejected

- **WHEN** a request carries valid client auth and a `refresh_token` whose row has `isRevoked=true`
- **THEN** the response is HTTP 400 with body `{ "error": "invalid_grant" }`
- **AND** no new tokens are issued

#### Scenario: Refresh with expired token rejected

- **WHEN** a request carries valid client auth and a `refresh_token` whose `expiresAt` is in the past
- **THEN** the response is HTTP 400 with body `{ "error": "invalid_grant" }`

#### Scenario: Refresh with unknown token rejected

- **WHEN** a request carries valid client auth and a `refresh_token` that does not exist in the database
- **THEN** the response is HTTP 400 with body `{ "error": "invalid_grant" }`

#### Scenario: Application without a REFRESH_TOKEN client rejected

- **WHEN** a request carries valid client auth for an application that has NO linked `OAuthClient` with `grantType=REFRESH_TOKEN`
- **THEN** the response is HTTP 400 with body `{ "error": "unauthorized_client" }`
