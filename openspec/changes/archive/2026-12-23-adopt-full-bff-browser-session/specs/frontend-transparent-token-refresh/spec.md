# Spec Delta

## ADDED Requirements

### Requirement: The client classifies a failed operation by its error code

The client SHALL classify the failure of an operation by its status and its `error` code, and SHALL NOT depend on the `message` text: 401 `invalid_token` means that the session ended, 409 `session_identity_changed` that the identity changed, and 503 `session_unavailable` that the issuer is not available. Any other error SHALL keep its normal handling.

#### Scenario: Session ended

- **WHEN** an operation fails with 401 `invalid_token`
- **THEN** the client takes the terminal path of `frontend-local-provider-login`

#### Scenario: Issuer not available

- **WHEN** an operation fails with 503 `session_unavailable`
- **THEN** the user reads a notice and stays signed in on the same page

### Requirement: The client never sends an operation again by itself

The client SHALL NOT send again an operation that failed for a session reason. The backend renews the tokens before it runs the operation, so no session failure is recoverable by a second attempt.

#### Scenario: Refused mutation

- **WHEN** a mutation fails with 401, 409 or 503 for a session reason
- **THEN** the client sends that mutation no second time and its caller receives the error

## MODIFIED Requirements

### Requirement: No construction-time circular dependency

The recovery wiring MUST reach the session recovery coordinator through a lazy `Injector` lookup at error time, so the Apollo client does not acquire a construction-time dependency on it or on `AuthenticationService` (which would recreate the `Apollo ↔ AuthenticationService` cycle that the split from the session store avoids). The dependency direction SHALL stay `graphql → authentication` and MUST NOT be inverted (HR-PORTS-001). The coordinator SHALL be exported from the `authentication` module's public barrel, so it is part of the module's declared surface and not an internal reached by accident. The Apollo factory itself reaches it by the same deep path it already uses for the module's other transport-facing exports, which keeps the factory's module graph free of the barrel's full re-export set; the applicable rule on import FORM is HR-BARRELS-001, whose severity is informational and whose existing frontend usage this follows. The session store keeps its zero-transport footprint and MAY still be injected eagerly.

#### Scenario: Apollo client constructs without the auth cycle

- **WHEN** the Apollo client and its links are constructed at bootstrap
- **THEN** no eager injection of the coordinator or of `AuthenticationService` occurs in the link chain
- **AND** the coordinator is resolved only when a recovery is actually needed
- **AND** no `NG0200` circular dependency is reported

### Requirement: Every recovery event produces exactly one user-facing outcome

The coordinator MUST emit exactly one user-facing outcome per recovery event, and no code path SHALL terminate a failed operation without one. An operation that ends silently is indistinguishable from an empty result for the user, because the client's default watch-query error policy discards errors: an affected list renders empty with no indication that anything failed. The notice therefore SHALL NOT live on the branches — it belongs on the coordinator's single exit, so that adding a branch cannot remove it.

A renewal at the backend is not a recovery event of the client: the operation succeeds and no notice is shown.

#### Scenario: A terminated operation still informs the operator

- **WHEN** a failed operation is terminated for a session reason
- **THEN** the operator is informed of what happened
- **AND** the screen does not render an empty result with no explanation

#### Scenario: Concurrent failures produce one notice, not one per operation

- **WHEN** several in-flight operations fail for the same session reason
- **THEN** exactly one notice is shown

#### Scenario: A successful transparent refresh shows no notice

- **WHEN** the access token is expired and the backend renews it during the operation
- **THEN** no notice is shown to the operator

## REMOVED Requirements

### Requirement: Transparent refresh and retry on access-expiry 401

**Reason**: The browser holds no refresh token and sends no refresh grant.

**Migration**: The backend renews the token before it runs the operation (`oauth-browser-session`).

### Requirement: Concurrent 401s share a single refresh

**Reason**: The browser holds no refresh token and sends no refresh grant.

**Migration**: `oauth-browser-session`, "The backend renews the tokens once at a time". The single notice stays in "Every recovery event produces exactly one user-facing outcome".

### Requirement: Each operation is retried at most once

**Reason**: The client retries no operation.

**Migration**: "The client never sends an operation again by itself".

### Requirement: Only user operations trigger a refresh

**Reason**: The browser holds no refresh token and sends no refresh grant.

**Migration**: None. The sign-in requests stay outside the GraphQL client.

### Requirement: Exactly one component may issue a refresh grant

**Reason**: The browser holds no refresh token and sends no refresh grant.

**Migration**: The backend session is the only owner of the grant (`oauth-browser-session`).
