## MODIFIED Requirements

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

- **WHEN** a client sends a `client_id` matching an existing `OAuthApplication.code` but a `client_secret` that does not match that application's `secret`
- **THEN** the response is HTTP 401 with body `{ "error": "invalid_client" }`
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
