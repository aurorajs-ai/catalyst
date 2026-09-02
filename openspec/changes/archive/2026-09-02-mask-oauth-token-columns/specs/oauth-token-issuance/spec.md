## MODIFIED Requirements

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
