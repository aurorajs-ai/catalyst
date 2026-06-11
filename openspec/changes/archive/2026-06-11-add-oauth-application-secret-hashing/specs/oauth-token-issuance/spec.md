## MODIFIED Requirements

### Requirement: Password grant flow issues access + refresh tokens after verifying credentials

When `grant_type=password`, the endpoint MUST require body parameters `username` and `password`. Before verifying the resource owner, the handler SHALL authenticate the client and resolve its technical configuration:

1. Find the `OAuthApplication` whose `code` equals the Basic `client_id`. If none exists, reject with `invalid_client`.
2. Verify the Basic `client_secret` against the stored `OAuthApplication.secret` bcrypt hash using `bcrypt.compare`. On mismatch, reject with `invalid_client`. The not-found and mismatch cases MUST be indistinguishable to the caller (no application-code enumeration); a dummy comparison runs on the not-found path so timing does not reveal whether the code existed. This mirrors the IAM user verification path (`bcrypt.compareSync(password, user.password)`).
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

- **WHEN** a request `POST /api/oauth/token` carries valid Basic auth (`client_id` = an existing `OAuthApplication.code`, `client_secret` = the plaintext whose bcrypt hash is stored as that application's secret), `grant_type=password`, `username=carlos`, `password=correct`, the application has a linked `OAuthClient` with `grantType=PASSWORD`, and the user exists with an active account
- **THEN** the response is HTTP 200 with `{ access_token, token_type: "Bearer", expires_in, refresh_token }`
- **AND** a new row exists in `o_auth_access_token` for that account with `clientId` = the resolved `OAuthClient.id`
- **AND** a new row exists in `o_auth_refresh_token` linked via one-to-one to the access token
- **AND** a new row exists in `o_auth_credential` with `grantType=PASSWORD`, the requester's IP and User-Agent

#### Scenario: Wrong client secret returns invalid_client via bcrypt.compare

- **WHEN** a request carries Basic auth whose `client_secret` plaintext does not match the stored bcrypt hash of the resolved `OAuthApplication`
- **THEN** `bcrypt.compare` returns false and the response is `invalid_client`
- **AND** the result is indistinguishable in error and timing from an unknown `client_id`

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
