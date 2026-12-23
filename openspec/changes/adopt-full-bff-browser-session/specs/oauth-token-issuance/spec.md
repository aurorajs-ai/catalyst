# Spec Delta

## MODIFIED Requirements

### Requirement: Rate limiting on `/api/oauth/token`

The endpoint `POST /api/oauth/token` MUST be rate-limited via `@nestjs/throttler`. The limit SHALL default to 5 requests per 60_000 ms (1 minute) per remote IP address, configurable via env vars `THROTTLE_OAUTH_TOKEN_LIMIT` (default 5) and `THROTTLE_OAUTH_TOKEN_TTL_MS` (default 60000). Requests in excess of the limit MUST be rejected with HTTP 429 and the standard `Retry-After` header. A request with HTTP Basic whose `client_id` is a registered application that declares `CLIENT_SECRET_BASIC` SHALL have its own budget instead, counted per `client_id` and IP address, configurable via `THROTTLE_OAUTH_CONFIDENTIAL_CLIENT_LIMIT` (default 120) with the same window, because one satellite backend renews the sessions of all its users from one address. HTTP Basic with any other `client_id` SHALL spend the budget of the IP address, so a caller cannot open a new budget with an invented name. The budget can thus show that a confidential `client_id` exists: a `client_id` is a public identifier, not a secret. No other endpoint in the application is required to carry rate limiting in this phase.

#### Scenario: 6th request within 1 minute throttled

- **WHEN** the same IP sends 6 requests to `POST /api/oauth/token` within 60 seconds with defaults
- **THEN** the first 5 are processed normally (any of them may succeed or fail by credentials)
- **AND** the 6th returns HTTP 429 with a `Retry-After` header

#### Scenario: Throttle limit configurable

- **WHEN** the application boots with `THROTTLE_OAUTH_TOKEN_LIMIT=100`
- **THEN** 100 requests within the TTL window are processed
- **AND** the 101st is throttled

#### Scenario: A satellite renews many sessions

- **WHEN** one satellite backend sends 60 refresh grants with HTTP Basic within 60 seconds with defaults
- **THEN** none of them is throttled

#### Scenario: The confidential budget has a limit

- **WHEN** one address sends 121 requests with HTTP Basic for the same `client_id` within 60 seconds with defaults
- **THEN** the last one returns HTTP 429, whether or not the secret is correct

#### Scenario: Invented client names share the budget of the address

- **WHEN** one address sends 6 requests with HTTP Basic within 60 seconds with defaults, each with a different `client_id` that no application has
- **THEN** the 6th returns HTTP 429

#### Scenario: HTTP Basic for a public application

- **WHEN** one address sends 6 requests with HTTP Basic for an application that declares `NONE` within 60 seconds with defaults
- **THEN** the 6th returns HTTP 429

### Requirement: Client authentication follows the application's declared token endpoint auth method

Every `OAuthApplication` SHALL declare `tokenEndpointAuthMethod`, one of `NONE` or `CLIENT_SECRET_BASIC` (RFC 7591 §2 vocabulary), defaulting to `CLIENT_SECRET_BASIC`. The token endpoint and the revocation endpoint SHALL identify the client either from the HTTP Basic `Authorization` header (`client_id:client_secret`, RFC 6749 §2.3.1) or, when that header is absent, from the `client_id` form parameter with no secret (RFC 6749 §2.3.1, §3.2.1). A `client_secret` form parameter SHALL NOT be read. Authentication SHALL read the declared method of the application found by `code` = `client_id` BEFORE any secret comparison and SHALL decide only from it — the framework never infers the client type from what the request happens to carry:

- `NONE` (public client): the request MUST identify the client by the `client_id` form parameter and MUST NOT present a secret; a request for a `NONE` application that carries HTTP Basic credentials MUST be rejected with `invalid_client`. No secret comparison runs.
- `CLIENT_SECRET_BASIC` (confidential client): the request MUST carry HTTP Basic credentials whose secret matches the stored bcrypt hash; a request that identifies the client only by the `client_id` form parameter, a wrong secret, or a stored secret that is null MUST be rejected with `invalid_client`. These failures and an unknown `client_id` MUST be indistinguishable in body and timing (a dummy bcrypt comparison runs whenever there is no stored hash to compare).

A public client is identified, not authenticated: the guarantees of a code exchange by a public client come from PKCE S256 and the code binding (`oauth-authorization-code`), and those of its refresh token from rotation with revocation by `authorizationCodeId` (BR-OAUTH-REFRESHTOKEN-002), both unchanged.

#### Scenario: Public client exchanges a code without a secret

- **WHEN** `POST /api/o-auth/token` carries no `Authorization` header, `client_id=aurora-mobile` in the form body, `grant_type=authorization_code`, a valid code, its `redirect_uri` and a matching `code_verifier`, and the `aurora-mobile` application declares `NONE`
- **THEN** the response is HTTP 200 with `{ access_token, token_type: "Bearer", expires_in, refresh_token }`

#### Scenario: Public client refreshes without a secret

- **WHEN** `POST /api/o-auth/token` carries `client_id=aurora-mobile` in the form body, `grant_type=refresh_token` and a live refresh token issued to a client of `aurora-mobile`, which declares `NONE`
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
