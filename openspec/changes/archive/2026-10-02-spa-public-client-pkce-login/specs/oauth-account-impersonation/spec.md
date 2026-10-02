## MODIFIED Requirements

### Requirement: Impersonation is a dedicated flow exposed over both transports

The system SHALL expose account impersonation as a dedicated OAuth protocol flow over GraphQL
(mutation `oAuthCreateImpersonateToken`) and REST (`POST /api/o-auth/impersonate`), and both
transports MUST delegate to the same composite handler without replicating any validation, veto, or
issuance logic. Impersonation MUST NOT be exposed as an additional `grant_type` of
`POST /api/o-auth/token`: that endpoint authenticates an application by its declared client
authentication method, whereas impersonation is requested by an already-authenticated principal
presenting a Bearer token. The flow follows the hand-written protocol-flow structure per HR-FLOWS-001,
and its canonical transport-agnostic input is declared in the flows domain layer.

#### Scenario: GraphQL mutation delegates to the composite handler

- **WHEN** an authorized client calls the `oAuthCreateImpersonateToken` mutation with a target account id
- **THEN** the resolver parses the payload and invokes the composite handler with the canonical input
- **AND** it returns the issued impersonation credential

#### Scenario: REST endpoint delegates to the same composite handler

- **WHEN** an authorized client calls `POST /api/o-auth/impersonate` with a target account id
- **THEN** the controller parses the request and invokes the same composite handler with the canonical input
- **AND** it responds with HTTP 200 and the issued impersonation credential

#### Scenario: Neither transport carries its own decision logic

- **WHEN** the impersonation controller and resolver are inspected
- **THEN** neither contains the permission checks, the vetoes, the token TTL, or the audit write
- **AND** both call the composite handler exactly once per request

#### Scenario: The token endpoint keeps its grant set

- **WHEN** `POST /api/o-auth/token` receives any grant type value other than `refresh_token` or `authorization_code`
- **THEN** it is rejected as an unsupported grant type
- **AND** impersonation is not reachable through that endpoint

### Requirement: The issued token identifies the real actor

The issued impersonation access token MUST carry, in addition to the claims a normal access token
carries, a claim identifying the account that requested the impersonation. Tokens issued by the two
normal grant flows MUST NOT carry that claim. The claim MUST identify the requester, not the target;
the target remains the token's subject, so the impersonated session resolves the target's identity
and permissions everywhere.

#### Scenario: Impersonation token names both parties

- **WHEN** an administrator impersonates a target account
- **THEN** the issued token's subject identifies the target account
- **AND** the issued token additionally identifies the administrator as the acting party

#### Scenario: Normal tokens are unchanged

- **WHEN** a token is issued by the refresh-token or authorization-code grant
- **THEN** it carries no actor claim
- **AND** its claim set is exactly what it was before this change

#### Scenario: The impersonated session resolves the target's permissions

- **WHEN** a request is made with an impersonation token
- **THEN** authorization decisions use the target account's permissions, not the actor's
