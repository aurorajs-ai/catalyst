# oauth-account-impersonation Specification

## Purpose
Defines how an authorized administrator obtains a short-lived, non-renewable credential that acts as
another account, how the resulting token identifies the real actor, which escalation paths are
refused, and what audit evidence every impersonation leaves behind.

## Requirements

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

### Requirement: Impersonation requires the `oAuth.credential.impersonalize` permission

The system MUST reject any impersonation request that does not present a valid access token whose
account holds the `oAuth.credential.impersonalize` permission. The permission SHALL be seeded as part
of the `o-auth` bounded context with no role assigned, so that the capability is inert after
deployment until an administrator deliberately grants it to a role.

#### Scenario: Unauthenticated request is rejected

- **WHEN** an impersonation request arrives without a valid Bearer token
- **THEN** it is rejected as unauthorized
- **AND** no token is issued and no audit row is written

#### Scenario: Authenticated but unauthorized request is rejected

- **WHEN** an authenticated principal without `oAuth.credential.impersonalize` requests impersonation
- **THEN** the request is rejected as forbidden
- **AND** no token is issued and no audit row is written

#### Scenario: Permission ships unassigned

- **WHEN** the `o-auth` seed is applied to a fresh installation
- **THEN** a permission named `oAuth.credential.impersonalize` exists
- **AND** it is assigned to no role, so no account can impersonate until an administrator grants it

### Requirement: Anti-escalation vetoes refuse privileged, chained, and self impersonation

The system MUST refuse an impersonation request in each of the following cases, answering forbidden
without issuing a token and without writing an audit row: (V1) the target account holds ANY
permission in the impersonation privilege deny-list — a permission that would let the requester mint
equivalent or greater privilege from inside the impersonated session, not merely
`oAuth.credential.impersonalize` itself; (V2) the requesting principal's own access token already
identifies an actor, i.e. the request is made from within an impersonated session; (V3) the target
account is the requester's own account. V1 MUST be evaluated against the target's permission snapshot
as refreshed during this request, never against a stale snapshot. A target that does not exist, is
inactive, or has no associated client MUST also be refused, and the refusal MUST NOT reveal which of
those conditions applied beyond the corresponding error class.

The deny-list MUST default to a built-in set covering, at minimum: `oAuth.credential.impersonalize`
itself; the write surface (create/update/upsert/delete) of IAM role, account, and permission
management; the write surface of OAuth client, application, and credential management; the
account-password-reset-capable writes on IAM user management; the write surface of the runtime
key-value configuration store the deny-list override itself is read from; and the write surface of
OAuth authorization-code issuance. The deny-list MUST NOT include any read-only permission (a
permission whose name identifies it as an access/list/read operation) — a target holding only
read-only permissions MUST be allowed, **except** for the modules identified below as
credential-bearing, where the read-only permission itself grants access to a usable credential.

**Credential-bearing modules cover their read verbs too.** OAuth access-token issuance, OAuth
refresh-token issuance, and OAuth authorization-code issuance each persist the live credential
value (JWT, refresh token, or code) in an unmasked, readable column — the read surface for these
three modules does not describe the credential, it reproduces it. The deny-list MUST therefore also
cover the read-only permission of each of these three modules (in addition to their write surface),
because a target holding only that read permission can retrieve another account's live credential
through the ordinary read surface and use it directly, without needing any write permission at all.
This is a deliberate, narrow exception to the general "read-only permissions are never
deny-listed" rule above, scoped to exactly these three modules, because only their read verb hands
back something usable as a bearer credential rather than descriptive metadata.

This built-in default set is also the non-overridable FLOOR. The configuration value an operator
sets at runtime, without a redeploy, MUST be combined with the floor as a UNION — it MAY add
permissions the floor does not already cover, but MUST NEVER cause a floor permission to stop being
refused, including through an explicitly configured empty list. When the configuration is absent,
unreadable, or malformed, the system MUST fall back to the floor itself — NEVER to an empty list,
which would silently disable the veto.

**Rationale (supersedes the prior "honored as a deliberate override" design).** The deny-list's own
runtime override is stored in the same runtime key-value table that the key-value write permissions
guard. A design where the configured value REPLACES the default allows an account holding only the
key-value write permission — never itself denylisted before this floor — to impersonate a peer, use
that session to set the override to an empty list, and permanently disable V1 for every future
impersonation, including of `oAuth.credential.impersonalize` holders, with no redeploy required to
either cause or reverse it. The union-with-floor design closes this: the override can only ever grow
the refused set.

#### Scenario: Impersonating another privilege holder is refused

- **WHEN** an authorized administrator requests impersonation of an account that also holds `oAuth.credential.impersonalize`
- **THEN** the request is refused as forbidden
- **AND** no token is issued and no audit row is written

#### Scenario: Impersonating an account that can mint privilege by another door is also refused

- **WHEN** an authorized administrator requests impersonation of an account that does NOT hold `oAuth.credential.impersonalize` but DOES hold a deny-listed write permission (for example, the ability to create IAM roles, promote IAM accounts, or reset another user's password)
- **THEN** the request is refused as forbidden, exactly as if the target held `oAuth.credential.impersonalize`
- **AND** no token is issued and no audit row is written

#### Scenario: A target holding only read-only permissions is allowed

- **WHEN** the target account's permission snapshot contains only read-only permissions (e.g. `.access` / `.get` operations), none of them deny-listed
- **THEN** the request is NOT refused by V1

#### Scenario: Impersonation chains are refused

- **WHEN** a request is made with an access token that already identifies an actor
- **THEN** the request is refused as forbidden regardless of the target
- **AND** no token is issued and no audit row is written

#### Scenario: Self-impersonation is refused

- **WHEN** the requested target account is the requesting principal's own account
- **THEN** the request is refused as forbidden
- **AND** no token is issued and no audit row is written

#### Scenario: Unknown or unusable target is refused

- **WHEN** the target account does not exist, is inactive, or has no associated client
- **THEN** the request is refused without issuing a token
- **AND** no audit row is written

#### Scenario: The privilege veto reads a fresh permission snapshot

- **WHEN** the target account's permission to impersonate was granted after its last login, so its stored snapshot does not yet contain it
- **THEN** the request is still refused, because the veto is evaluated after the snapshot is refreshed for this request

#### Scenario: An operator-configured deny-list ADDS to the floor without a redeploy

- **WHEN** an operator has set a runtime configuration value listing an additional permission not already in the built-in default
- **THEN** V1 evaluates the target's permissions against the UNION of the built-in default (floor) and the configured list
- **AND** the newly configured permission is refused, in addition to every floor permission

#### Scenario: A missing or malformed deny-list configuration fails closed to the floor

- **WHEN** the runtime configuration value for the deny-list is absent, unreadable, or malformed
- **THEN** V1 evaluates the target's permissions against the built-in default (floor) deny-list
- **AND** the veto is never silently disabled by treating the missing configuration as an empty list

#### Scenario: An empty or narrowed configured deny-list cannot weaken the floor

- **WHEN** an operator has set the runtime configuration value to an empty list, or to a list that omits a permission the floor covers
- **THEN** V1 still refuses every floor permission — the target's permissions are evaluated against the floor, unioned with whatever the configuration additionally lists
- **AND** a floor permission is NEVER allowed through as a result of any configured value, hostile or accidental

#### Scenario: Impersonating an account able to rewrite the deny-list's own configuration is refused

- **WHEN** an authorized administrator requests impersonation of an account that holds the write permission for the runtime key-value configuration store (the same store the deny-list override is read from)
- **THEN** the request is refused as forbidden, because that permission is in the built-in floor
- **AND** no token is issued and no audit row is written

#### Scenario: Impersonating an account able to mint authorization codes is refused

- **WHEN** an authorized administrator requests impersonation of an account that holds the write permission for OAuth authorization-code issuance
- **THEN** the request is refused as forbidden, because that permission is in the built-in floor
- **AND** no token is issued and no audit row is written
- **AND** this closes an escape from both the short-lived, non-renewable nature of the impersonation credential and its `act`-bearing audit trail: an authorization code exchanged at the standard token endpoint issues a full, non-impersonation token pair with no actor claim

#### Scenario: Impersonating an account able to only READ another account's access token is refused

- **WHEN** an authorized administrator requests impersonation of an account that holds ONLY the
  read-only permission for OAuth access-token issuance, and no write permission at all
- **THEN** the request is refused as forbidden, because that read-only permission is in the
  built-in floor for this credential-bearing module
- **AND** no token is issued and no audit row is written
- **AND** this closes the sharpest chain in this deny-list: reading another account's stored access
  token returns the raw, usable bearer credential itself, exploitable with no write permission and
  no further steps

#### Scenario: Impersonating an account able to only READ another account's refresh token is refused

- **WHEN** an authorized administrator requests impersonation of an account that holds ONLY the
  read-only permission for OAuth refresh-token issuance
- **THEN** the request is refused as forbidden, for the same reason as the access-token case above
- **AND** no token is issued and no audit row is written

#### Scenario: Impersonating an account able to only READ another account's authorization code is refused

- **WHEN** an authorized administrator requests impersonation of an account that holds ONLY the
  read-only permission for OAuth authorization-code issuance
- **THEN** the request is refused as forbidden, for consistency with the other two credential-bearing
  modules: the stored code is likewise a readable, usable credential value, not descriptive metadata
- **AND** no token is issued and no audit row is written

#### Scenario: The read-only carve-out still applies to every other module

- **WHEN** the target account's permission snapshot contains only read-only permissions of modules
  OTHER than OAuth access-token, refresh-token, and authorization-code issuance (for example
  `iam.role.get` or `tools.keyValue.access`)
- **THEN** the request is NOT refused by V1 — the credential-bearing exception does not widen into a
  general distrust of read permissions

### Requirement: The impersonation credential is a short-lived access token with no refresh token

The system SHALL issue exactly one access token per successful impersonation and MUST NOT issue a
refresh token or persist a refresh-token record. The access token's lifetime MUST be governed by its
own configuration value, independent of the normal access-token lifetime, and MUST default to a value
substantially shorter than a normal session. Because no refresh token exists, the credential MUST NOT
be renewable by any means: once it expires, the holder must request a new impersonation, which
re-runs the permission check and all vetoes.

#### Scenario: Only an access token is issued

- **WHEN** an impersonation request succeeds
- **THEN** the response carries an access token, its token type, and its remaining lifetime in seconds
- **AND** the response carries no refresh token
- **AND** no refresh-token record is persisted

#### Scenario: Lifetime honors its own configuration

- **WHEN** the impersonation token lifetime is configured to a given number of seconds
- **THEN** the issued token expires exactly that many seconds after issuance
- **AND** changing the normal access-token lifetime does not alter it

#### Scenario: Default lifetime is short

- **WHEN** no impersonation lifetime is configured
- **THEN** the issued token expires within fifteen minutes of issuance

#### Scenario: The credential cannot be renewed

- **WHEN** a holder attempts to obtain a new token from an impersonation credential through the refresh-token grant
- **THEN** the attempt fails, because no refresh token was ever issued for it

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

### Requirement: Impersonation refreshes the target's permission snapshot at issuance, and V1 fails closed if it cannot

The system SHALL refresh the target account's denormalized permission snapshot at the point where the
impersonation flow loads that account, extending to this fourth issuance path the behavior
BR-IAM-ACCOUNT-001 defines for the three grant flows. This closes the staleness window so that an
impersonated session can never show permissions the target no longer holds, and it makes the
privilege veto (V1) authoritative. The recompute algorithm itself — derive from current roles, write
only when changed — is specified by the `account-loader-permission-refresh` capability and MUST NOT be
reimplemented in this flow.

That capability's own default failure mode is fail-soft (serve the stored snapshot rather than block
the caller), which remains correct and unchanged for the three token-issuance grants — a stale
permission snapshot must never turn an ordinary login into a hard failure. The impersonation flow's
use of the refresh is different in kind: V1 is a security veto, not a display convenience, so a
refresh that could not be verified to have happened MUST NOT be treated as though it had. The system
MUST therefore request the refresh in a mode that surfaces a refresh failure as a failure of the
refresh step itself, and the flow MUST refuse the impersonation request when that happens — no token
issued, no audit row written — rather than falling back to a snapshot it cannot vouch for.

#### Scenario: Snapshot is refreshed before the token is signed

- **WHEN** an impersonation request passes the permission check
- **THEN** the target account is loaded with the permission refresh requested, before any token is signed

#### Scenario: Revoked permissions do not survive into the impersonated session

- **WHEN** a role change removed a permission from the target since its snapshot was last computed
- **THEN** the impersonated session does not hold that permission

#### Scenario: A refresh failure fails the impersonation closed

- **WHEN** the permission recompute fails internally while the target account is loadable
- **THEN** the impersonation request is refused
- **AND** no token is issued and no audit row is written
- **AND** the refusal is distinguishable from the anti-escalation vetoes (V1/V2/V3) and from the
  target existence/active/clientId refusals, since none of those conditions apply here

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
