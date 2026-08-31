## MODIFIED Requirements

### Requirement: JWT payload contains only minimal claims

The issued access JWT MUST contain exactly these claims and no others: `aci` (account id, UUID string), `iss` (the literal string `"Aurora Catalyst"`), `iat` (issued-at, seconds since epoch), `exp` (expiration, seconds since epoch). The single exception is an impersonation token, which MUST additionally carry `act` (an object whose `aci` is the UUID string of the account that requested the impersonation) and no other extra claim; tokens issued by the `password`, `refresh_token`, and `authorization_code` grants MUST NOT carry `act`. The token MUST be signed with RS256 using the private key loaded from the path in `OAUTH_PRIVATE_KEY_PATH`. The token MUST NOT contain `dPermissions`, `dApplicationCodes`, `dTenants`, `scopes`, `roles`, `email`, `username`, or any other denormalized account data — the `act` exception carries an account identifier only, never account data; consumers retrieve those via the `iamMeAccount` GraphQL query against the issuer.

#### Scenario: JWT payload shape

- **WHEN** the password grant issues a token for `accountId="abc-123"`
- **THEN** the decoded JWT payload equals `{ aci: "abc-123", iss: "Aurora Catalyst", iat: <number>, exp: <number> }` with exactly four keys

#### Scenario: Impersonation JWT payload shape

- **WHEN** the impersonation flow issues a token for target `accountId="abc-123"` on behalf of actor `accountId="admin-9"`
- **THEN** the decoded JWT payload equals `{ aci: "abc-123", act: { aci: "admin-9" }, iss: "Aurora Catalyst", iat: <number>, exp: <number> }` with exactly five keys

#### Scenario: JWT signed with RS256

- **WHEN** the JWT header is inspected
- **THEN** `alg` is `"RS256"` and `typ` is `"JWT"`

#### Scenario: JWT exp respects JWT_ACCESS_TTL_SECONDS

- **WHEN** `JWT_ACCESS_TTL_SECONDS=3600` is set
- **THEN** the issued JWT has `exp - iat == 3600`

#### Scenario: Impersonation exp is governed by its own setting

- **WHEN** `JWT_IMPERSONATION_TTL_SECONDS=900` is set and an impersonation token is issued
- **THEN** that JWT has `exp - iat == 900`
- **AND** tokens issued by the three grant flows still honor `JWT_ACCESS_TTL_SECONDS`

### Requirement: `OAuthCredential` aggregate logs every successful token issuance

The system MUST persist exactly one `OAuthCredential` row per successful response from `POST /api/oauth/token`, and exactly one row per successful impersonation issued by the impersonation flow. The row MUST contain `grantType` (enum: `PASSWORD`, `REFRESH_TOKEN`, `AUTHORIZATION_CODE`, `IMPERSONATION`), `accountId` (the account the token acts as — the target account for an impersonation), `accessTokenId` (FK to the newly created access token), `refreshTokenId` (FK to the newly created refresh token, may be null if no refresh token was issued, and always null for `IMPERSONATION`), `impersonatorAccountId` (FK to the account that requested an impersonation; null for every other grant type), `ipAddress` (string, max 45 chars to fit IPv6), `userAgent` (string, max 255 chars, may be truncated). It MUST NOT contain `clientSecret`, `password`, `redirect`, or any other sensitive data. A failed token issuance (any HTTP 400/401 response) and a refused impersonation MUST NOT persist an `OAuthCredential` row.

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
