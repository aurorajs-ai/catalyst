# frontend-transparent-token-refresh Specification

## Purpose
TBD - created by archiving change add-transparent-token-refresh. Update Purpose after archive.

## Requirements
### Requirement: Transparent refresh and retry on access-expiry 401

The Apollo client SHALL, when a user (Bearer) operation fails with the access-expiry `UNAUTHENTICATED` error and a refresh token is present, hand the failure to the session recovery coordinator, which attempts the shared refresh grant and retries the failed operation, so a still-valid session continues without the user noticing. The error link MUST NOT classify the recovery or decide the branch itself; it reports the failure and re-sends the operation only when the coordinator authorizes it.

Before the operation is RE-SENT, the client SHALL verify that the identity it was issued under is still the current one, using the identity generation stamped on the operation when it was sent. The check at handling time is not sufficient: a refresh is a network round trip, and an impersonation can become active while it is in flight, after which re-sending re-runs the header link and attaches a DIFFERENT identity's credential to the original request. The verification therefore SHALL be repeated immediately before the re-send.

#### Scenario: Expired access is refreshed and the operation retried

- **WHEN** a Bearer GraphQL operation returns the access-expiry 401 and the token store holds a refresh token
- **THEN** the coordinator's shared grant runs, and on success the same operation is retried
- **AND** the retried operation carries the fresh Bearer token (via the existing context link) and succeeds
- **AND** the user is not redirected

#### Scenario: An identity change during the refresh cancels the re-send

- **WHEN** an operation is awaiting the shared refresh grant AND an impersonation becomes active before the grant resolves
- **THEN** the operation is NOT re-sent
- **AND** no request carries the new identity's credential for an operation issued under the previous one
- **AND** the operator is informed that the operation did not complete

#### Scenario: Refresh fails → sign out

- **WHEN** the refresh attempt fails (no refresh token, or the refresh grant returns `invalid_grant`)
- **THEN** the coordinator takes the terminal path: the credentials are cleared and the operator is informed
- **AND** from the error link the operator is returned to `/auth/sign-in`

### Requirement: Concurrent 401s share a single refresh

The client SHALL coalesce simultaneous access-expiry 401s into a single in-flight refresh (single-flight): concurrent failing operations MUST await the same refresh and retry after it, never triggering more than one refresh per expiry. The flight SHALL be owned by the coordinator and SHALL be per recovery KIND — a refresh grant, an impersonation unwind, and a terminal sign-out are distinct operations with distinct outcomes, so collapsing them into one latch would make one wait on another for no reason, while splitting a kind across two owners would let two of them run at once.

The flight MUST NOT be a boolean reset on completion. A flag cleared in a completion callback is already back to its initial value before the next failure callback runs, so it coalesces nothing; the latch SHALL be the pending operation itself, which a later caller can await.

#### Scenario: Several operations expire at once

- **WHEN** multiple Bearer operations return the access-expiry 401 within the same window
- **THEN** exactly one refresh grant runs
- **AND** every queued operation is retried once the shared refresh resolves

#### Scenario: A terminal sign-out has one owner

- **WHEN** several operations fail in a way that ends the session
- **THEN** exactly one sign-out is performed and the operator is informed once
- **AND** no second latch elsewhere in the client can start a competing sign-out

#### Scenario: An unwind does not wait behind a refresh grant

- **WHEN** an impersonation unwind and a refresh grant are both warranted at the same time
- **THEN** each proceeds under its own flight
- **AND** neither is delayed by the other

### Requirement: Each operation is retried at most once

The client MUST retry a given operation at most once after a refresh, so a credential that keeps failing cannot drive an unbounded refresh loop.

Two mechanisms hold this, and the distinction matters because only one of them is ours. The PRIMARY enforcer is the Apollo error link itself: it opens a single subscription downstream and, when its handler returns an Observable, pipes that retry straight to the outer observer with no error inspection wrapped around it. A retried operation's second failure therefore cannot re-enter the error handler at all — measured, not inferred. The SECONDARY enforcer is the client's own already-retried marker, which terminates the operation instead of refreshing again. That marker is dormant while every operation emits once, and becomes load-bearing the moment the transport can emit more than one errored payload for a single operation — `@defer`, `@stream`, multipart or subscriptions, none of which this application uses today.

The marker MUST NOT be removed on the grounds that it never fires. Its dormancy is a property of the current transport, not of the requirement.

#### Scenario: A retried operation's second failure never re-enters the recovery path
- **WHEN** an operation is retried after a successful refresh and the retried request fails with the access-expiry 401 again
- **THEN** no further refresh is attempted
- **AND** the error handler does not run a second time for that operation
- **AND** the failure surfaces to the caller

#### Scenario: A multi-emission transport still terminates the operation
- **WHEN** the transport emits a second errored payload for an operation already marked as retried
- **THEN** the operation is terminated rather than refreshed again

### Requirement: Only user operations trigger a refresh

Refresh SHALL be attempted only for GraphQL user (Bearer) operations. The token endpoint calls — code exchange, refresh grant and revocation — SHALL be plain REST requests to `/o-auth/token` and `/o-auth/revoke` that do not traverse the Apollo link chain, so a failed exchange, a failed revocation or the refresh grant itself can never re-enter the refresh path. The refresh grant SHALL be a form-urlencoded `POST {environment.api.rest}/o-auth/token` with `grant_type=refresh_token`, `refresh_token` and `client_id`, with no `Authorization` header, issued only by the session recovery coordinator.

#### Scenario: Failed login does not trigger refresh

- **WHEN** the code exchange at `/auth/callback` fails
- **THEN** the client does NOT attempt a token refresh

#### Scenario: Failed refresh does not trigger another refresh

- **WHEN** the refresh grant answers `invalid_grant`
- **THEN** the client does NOT attempt another token refresh
- **AND** the coordinator takes its terminal path

#### Scenario: The refresh grant is a public-client REST request

- **WHEN** the coordinator refreshes the session
- **THEN** exactly one form-urlencoded request reaches `/api/o-auth/token` with `grant_type=refresh_token`, the stored refresh token and the `client_id`
- **AND** the request carries no `Authorization` header and no GraphQL operation is sent for it

### Requirement: No construction-time circular dependency

The recovery wiring MUST reach the session recovery coordinator through a lazy `Injector` lookup at error time, so the Apollo client does not acquire a construction-time dependency on it or on `AuthenticationService` (which would recreate the `Apollo ↔ AuthenticationService` cycle that the `TokenStore` split avoids). The dependency direction SHALL stay `graphql → authentication` and MUST NOT be inverted (HR-PORTS-001). The coordinator SHALL be exported from the `authentication` module's public barrel, so it is part of the module's declared surface and not an internal reached by accident. The Apollo factory itself reaches it by the same deep path it already uses for the module's other transport-facing exports, which keeps the factory's module graph free of the barrel's full re-export set; the applicable rule on import FORM is HR-BARRELS-001, whose severity is informational and whose existing frontend usage this follows. `TokenStore` keeps its zero-transport footprint and MAY still be injected eagerly.

#### Scenario: Apollo client constructs without the auth cycle

- **WHEN** the Apollo client and its links are constructed at bootstrap
- **THEN** no eager injection of the coordinator or of `AuthenticationService` occurs in the link chain
- **AND** the coordinator is resolved only when a recovery is actually needed
- **AND** no `NG0200` circular dependency is reported

### Requirement: Exactly one component may issue a refresh grant

The client MUST concentrate the refresh grant in ONE owner — the session recovery coordinator — and no other component SHALL be able to issue one. The refresh token is single-use and the backend revokes it on first use, so a second concurrent grant makes one of the two callers lose: it presents an already-revoked token, receives `invalid_grant`, and clears the credentials. Because that failure carries no message and no translation key by protocol design, the operator loses the session with no explanation. A single flight that any caller can bypass is not a single flight, so the guarantee SHALL be structural: the grant is unreachable from outside the coordinator, not merely discouraged.

Every entry point that can detect an unusable credential — the route guard, the Apollo error link, and any caller added later — SHALL await the coordinator's shared flight rather than start work of its own.

#### Scenario: The route guard and the error link share one grant

- **WHEN** a route guard detects an expired access token while an unrelated in-flight operation fails with the access-expiry 401 against the same credential
- **THEN** exactly ONE refresh grant is sent to the backend
- **AND** both callers observe the outcome of that single grant
- **AND** the session is not cleared and the operator is not sent to the sign-in screen

#### Scenario: No second grant is reachable from outside the coordinator

- **WHEN** TypeScript compiles the frontend
- **THEN** no code outside the coordinator can call the refresh grant, because the method is not exposed on any other surface
- **AND** a new caller has to go through the coordinator, and therefore through its flight

#### Scenario: A recovery triggered while a grant is already in flight does not duplicate it

- **WHEN** a recovery is requested while the coordinator's refresh flight is still pending
- **THEN** the request joins the pending flight
- **AND** no additional grant is sent

### Requirement: Every recovery event produces exactly one user-facing outcome

The coordinator MUST emit exactly one user-facing outcome per recovery event, and no code path SHALL terminate a failed operation without one. An operation that ends silently is indistinguishable from an empty result for the user, because the client's default watch-query error policy discards errors: an affected list renders empty with no indication that anything failed. The notice therefore SHALL NOT live on the branches — it belongs on the coordinator's single exit, so that adding a branch cannot remove it.

Where the recovery is transparent and succeeds, the single outcome is the successful retry and no notice is shown; the requirement forbids a SILENT FAILURE, not a silent success.

#### Scenario: A terminated operation still informs the operator

- **WHEN** a failed operation cannot be recovered or re-sent, and is therefore terminated
- **THEN** the operator is informed of what happened
- **AND** the screen does not render an empty result with no explanation

#### Scenario: Concurrent failures produce one notice, not one per operation

- **WHEN** several in-flight operations fail against the same unusable credential
- **THEN** exactly one notice is shown

#### Scenario: A successful transparent refresh shows no notice

- **WHEN** the access token is expired, the shared grant succeeds, and the operation is retried successfully
- **THEN** no notice is shown to the operator
