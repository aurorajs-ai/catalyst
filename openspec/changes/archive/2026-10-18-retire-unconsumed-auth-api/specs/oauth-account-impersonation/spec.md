## RENAMED Requirements

- FROM: `### Requirement: Impersonation is a dedicated flow exposed over both transports`
- TO: `### Requirement: Impersonation is a dedicated flow exposed over GraphQL`

## MODIFIED Requirements

### Requirement: Impersonation is a dedicated flow exposed over GraphQL

The system SHALL expose account impersonation as a dedicated OAuth protocol flow over GraphQL only
(mutation `oAuthCreateImpersonateToken`), and the resolver MUST delegate to the composite handler
without replicating any validation, veto, or issuance logic. No REST route exposes impersonation
(`POST /api/o-auth/impersonate` is retired). Impersonation MUST NOT be exposed as an additional `grant_type` of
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

- **WHEN** the impersonation resolver is inspected (it is the only transport left)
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

### Requirement: Every successful impersonation is recorded in the credential audit log

The system MUST persist exactly one credential audit record per successful impersonation, recording
the grant type as impersonation, the target account, the acting account, the issued access token, the
requester's IP address, and the requester's user agent, with no refresh token reference. A refused
impersonation MUST NOT persist a record. The acting account MUST be stored as a queryable field, so
that "every impersonation performed by this account" and "every impersonation suffered by this
account" are both direct queries against the audit store. No GraphQL or REST operation reads the
audit log (`oAuthGetCredentials` and the other credential read operations are retired); the record is
written internally on every successful impersonation and read directly from the store. Successor of
BR-OAUTH-CREDENTIAL-003 (to be promoted).

#### Scenario: Successful impersonation writes one record

- **WHEN** an impersonation succeeds
- **THEN** exactly one credential audit record exists for it, with the grant type set to impersonation
- **AND** it references the target account, the acting account, and the newly issued access token
- **AND** it references no refresh token
- **AND** it carries the requester's IP address and user agent

#### Scenario: Refused impersonation writes nothing

- **WHEN** an impersonation request is refused for any reason
- **THEN** no credential audit record is created for that attempt

#### Scenario: Impersonations are queryable by actor

- **WHEN** the audit store is queried filtered by acting account
- **THEN** every impersonation that account performed is returned, without decoding any token

#### Scenario: The audit record carries no secret

- **WHEN** an impersonation audit record is inspected
- **THEN** it contains no password, client secret, or other credential material

## REMOVED Requirements

### Requirement: The REST impersonation response uses RFC 6749 member names

**Reason**: The REST route `POST /api/o-auth/impersonate` had no consumer and is retired; the GraphQL mutation is the only transport left, so its response contract (camelCase fields, actor and target claims) now lives in the requirement "Impersonation is a dedicated flow exposed over GraphQL".

**Migration**: Call the GraphQL mutation `oAuthCreateImpersonateToken`; read the token from `accessToken`, `tokenType` and `expiresIn`.
