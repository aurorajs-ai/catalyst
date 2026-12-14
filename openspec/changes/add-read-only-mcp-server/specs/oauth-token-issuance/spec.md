# Spec Delta

## MODIFIED Requirements

### Requirement: JWT payload contains only minimal claims

The issued access JWT MUST contain exactly these claims and no others (RFC 9068 §2.2, RFC 7519 §4.1): `sub` (account id, UUID string), `jti` (the id of the `OAuthAccessToken` row persisted for this token), `client_id` (the `OAuthApplication.code` that requested the token), `aud` (equal to `client_id`, except for a token issued for the MCP resource, whose `aud` is the MCP resource URL as defined by "The token endpoint binds the audience to the MCP resource"), `iss` (the single issuer value shared by the signer and every verifier), `iat`, `exp`. An impersonation token MUST additionally carry `act` (RFC 8693 §4.1), an object whose `sub` is the UUID string of the account that requested the impersonation, and no other extra claim; tokens issued by the `refresh_token`, `authorization_code` and `client_credentials` grants MUST NOT carry `act`. For a `client_credentials` token, `sub` is the id of the client's SERVICE account. The token MUST NOT carry `aci`, `scope`, `dPermissions`, `dApplicationCodes`, `dTenants`, `roles`, `email`, `username`, or any other denormalized account data. The JOSE header MUST be `{ alg: "RS256", typ: "at+jwt", kid: <the kid published by the JWKS endpoint> }`. The token MUST be signed with RS256 using the private key loaded from `OAUTH_PRIVATE_KEY_PATH`.

#### Scenario: JWT payload shape

- **WHEN** the authorization code grant issues a token for `accountId="abc-123"` requested by application `HUB`
- **THEN** the decoded payload has exactly the keys `sub`, `jti`, `client_id`, `aud`, `iss`, `iat`, `exp`
- **AND** `sub` is `"abc-123"`, `client_id` and `aud` are `"HUB"`, and `jti` is the id of the persisted `o_auth_access_token` row

#### Scenario: MCP resource JWT payload shape

- **WHEN** the authorization code grant issues a token from a code bound to the resource `https://erp.example/mcp`, requested by a CIMD application
- **THEN** the decoded payload has exactly the keys `sub`, `jti`, `client_id`, `aud`, `iss`, `iat`, `exp`
- **AND** `client_id` is the application code and `aud` is `"https://erp.example/mcp"`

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

## ADDED Requirements

### Requirement: The token endpoint binds the audience to the MCP resource

For `authorization_code`, a code bound to a resource SHALL yield an access token whose `aud` is that resource;
a `resource` form parameter, when present, SHALL equal the code's resource or the request SHALL fail with
`invalid_target` and issue nothing. The persisted access-token row SHALL record the audience. A code with no
resource SHALL keep `aud = client_id`. Implements the new access-token audience rule of this change.

#### Scenario: Exchange of a resource-bound code
- **GIVEN** a code bound to `https://erp.example/mcp`
- **WHEN** it is exchanged with `resource=https://erp.example/mcp` (or with no `resource`)
- **THEN** the access token's `aud` is `https://erp.example/mcp` and its row records that audience

#### Scenario: Mismatched resource at exchange
- **GIVEN** a code bound to `https://erp.example/mcp`
- **WHEN** it is exchanged with `resource=https://other.example/api`
- **THEN** the response is HTTP 400 with `error: "invalid_target"`, the code is not consumed and no token is issued

### Requirement: A refresh keeps the audience of the pair it rotates

The `refresh_token` grant SHALL issue the new access token with the audience recorded on the rotated access
row. A `resource` form parameter, when present, SHALL equal that audience or the request SHALL fail with
`invalid_target` before any rotation.

#### Scenario: Refresh of an MCP token
- **GIVEN** a refresh token whose paired access row records the audience `https://erp.example/mcp`
- **WHEN** its client refreshes with `resource=https://erp.example/mcp`
- **THEN** the new access token's `aud` is `https://erp.example/mcp`

#### Scenario: Refresh asking for another audience
- **WHEN** the same refresh token is presented with `resource=https://other.example/api`
- **THEN** the response is HTTP 400 with `error: "invalid_target"` and nothing is rotated or revoked

### Requirement: Impersonation is refused to a requester holding the MCP-resource token

The impersonation flow SHALL refuse explicitly, with HTTP 403 and `error="impersonation_audience_refused"`, a
requester whose token audience equals the MCP resource URL, before loading the target or signing anything.
The signed token inherits the requester's audience, so without this refusal a third-party credential could mint
another. The authentication layer already refuses that token on `/graphql`; this is defence in depth.

#### Scenario: Requester with the MCP-resource token
- **GIVEN** a requester whose token has `aud = "https://erp.example/mcp"`
- **WHEN** `oAuthCreateImpersonateToken` is invoked
- **THEN** it is refused, and no token or credential row is created

#### Scenario: Requester with another audience
- **GIVEN** a requester whose token has `aud = "aurora"`
- **WHEN** `oAuthCreateImpersonateToken` is invoked for a valid target
- **THEN** a token is issued as before
