# Spec Delta

## ADDED Requirements

### Requirement: The impersonation mutation refuses the session cookie

The mutation `oAuthCreateImpersonateToken` returns a token, so it SHALL accept only requests authenticated by an `Authorization` header. A request authenticated by the session cookie SHALL be refused as forbidden before any token is issued. Exception to BR-OAUTH-CREDENTIAL-005: a browser session starts an impersonation through `POST /auth/impersonation`, which returns no token.

#### Scenario: Cookie request

- **WHEN** a script in the page of a permitted operator calls the mutation with the session cookie
- **THEN** the request is refused, no token is issued and no audit row is written

#### Scenario: Bearer request

- **WHEN** a permitted operator calls the mutation with a Bearer token
- **THEN** the mutation answers as before

### Requirement: The end of an impersonation revokes its token

When an impersonation of a browser session ends (stop, sign-out or end of the session), the backend SHALL revoke the impersonation access token through the revoke flow with `tokenTypeHint` `access_token`. The revocation is best-effort: the return to the operator never waits for or depends on it. When the session ends because the account of the operator is revoked, that revocation includes the token (`oauth-token-revocation`).

#### Scenario: Stopping an impersonation revokes the impersonation token

- **GIVEN** an operator impersonating an account
- **WHEN** the operator stops the impersonation
- **THEN** the impersonation access token is revoked with `tokenTypeHint = "access_token"`
- **AND** the operator's own identity is restored regardless of the outcome of that call

#### Scenario: A stop without an impersonation revokes nothing

- **WHEN** stop is invoked in a session that is not impersonated
- **THEN** it reports that nothing changed, sends no revoke request and leaves the session untouched

#### Scenario: Signing out while impersonating revokes both credentials

- **WHEN** the operator signs out during an impersonation
- **THEN** the impersonation access token is revoked as an access token and the operator's refresh token is revoked

## MODIFIED Requirements

### Requirement: Impersonation is a dedicated flow exposed over GraphQL

The system SHALL issue an impersonation token to a caller only through a dedicated OAuth protocol flow over
GraphQL (mutation `oAuthCreateImpersonateToken`), and the resolver MUST delegate to the composite handler
without replicating any validation, veto, or issuance logic. No REST route returns an
impersonation token (`POST /api/o-auth/impersonate` is retired). The browser session
of the BFF is the one other caller of the composite handler (`oauth-browser-session`); it returns no token. Impersonation MUST NOT be exposed as an additional `grant_type` of
`POST /api/o-auth/token`: that endpoint authenticates an application by its declared client
authentication method, whereas impersonation is requested by an already-authenticated principal
presenting a Bearer token. The flow follows the hand-written protocol-flow structure per HR-FLOWS-001,
and its canonical transport-agnostic input is declared in the flows domain layer.

The mutation answers the issued token with the camelCase fields `accessToken`, `tokenType` and
`expiresIn` and no refresh token. The issued token carries the actor as `act.sub` and the target as
`sub` (claim set defined by `oauth-token-issuance`, "JWT payload contains only minimal claims"), and
like every access token it is revocable through its `jti` row. Successor of BR-OAUTH-CREDENTIAL-004
(to be promoted).

#### Scenario: GraphQL mutation delegates to the composite handler

- **WHEN** an authorized client calls the `oAuthCreateImpersonateToken` mutation with a target account id
- **THEN** the resolver parses the payload and invokes the composite handler with the canonical input
- **AND** it returns the issued impersonation credential

#### Scenario: REST endpoint delegates to the same composite handler

- **WHEN** a client calls `POST /api/o-auth/impersonate`
- **THEN** the route does not exist, so no REST controller delegates to the composite handler and the request is not served by any impersonation handler

#### Scenario: Neither transport carries its own decision logic

- **WHEN** the impersonation resolver is inspected (it is the only transport that returns a token)
- **THEN** it contains neither the permission checks, the vetoes, the token TTL, nor the audit write
- **AND** it calls the composite handler exactly once per request

#### Scenario: The mutation keeps its field names

- **WHEN** an authorized client calls `oAuthCreateImpersonateToken`
- **THEN** the result exposes `accessToken`, `tokenType`, `expiresIn` and no refresh token

#### Scenario: Impersonation token names target and actor with standard claims

- **WHEN** an administrator `admin-9` impersonates account `abc-123`
- **THEN** the issued token's `sub` is `"abc-123"` and its `act.sub` is `"admin-9"`
- **AND** it carries no `aci` claim

#### Scenario: The token endpoint keeps its grant set

- **WHEN** `POST /api/o-auth/token` receives any grant type value other than `refresh_token` or `authorization_code`
- **THEN** it is rejected as an unsupported grant type
- **AND** impersonation is not reachable through that endpoint

## REMOVED Requirements

### Requirement: Ending an impersonation revokes its access token

**Reason**: The frontend no longer holds or revokes a token.

**Migration**: "The end of an impersonation revokes its token" replaces it.
