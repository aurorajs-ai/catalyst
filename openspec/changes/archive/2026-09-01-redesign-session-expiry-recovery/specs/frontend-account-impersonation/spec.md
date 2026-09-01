## MODIFIED Requirements

### Requirement: Expiry of the impersonation credential returns the operator to their own session

The client MUST NOT sign the operator out when the impersonation credential expires. Because the
impersonation credential has no refresh token, the transparent-refresh path that normally recovers an
expired access token cannot apply to it (BR-OAUTH-CREDENTIAL-002); when an operation fails with
access expiry during an impersonated session, the client SHALL end the impersonation, restore the
operator's own session, and inform the operator that the impersonation ended. The behavior for a
normal expired session — attempt a transparent refresh, and sign out only if it fails — MUST be
unchanged.

The same rollback SHALL apply when the expiry is detected by a route guard rather than by a failed
operation, so navigating during an expired impersonated session returns the operator to their own
session instead of the sign-in screen. On that path the session-scoped state SHALL be re-materialized
too, and the navigation the guard is resolving SHALL be allowed to proceed. Several operations failing
at once with the same expired credential MUST produce ONE rollback and ONE notice, not one per failed
operation. If no stashed session remains to restore — another tab ended the session, or the stash was
removed — the client MUST NOT keep retrying the rollback: it SHALL take the normal unauthorized path
(sign out and return to sign-in), because an impersonation that cannot be unwound would otherwise
re-notify on every subsequent operation and never recover.

The guard-detected rollback SHALL NOT issue a refresh grant of its own. Restoring the operator's own
session can reveal that the operator's access token is ALSO expired — the common case, since the
impersonation credential is short-lived and the operator's is not — and the recovery that follows
SHALL join the single shared grant rather than start a second one. Two grants against a single-use
refresh token end the operator's session silently, which is the outcome this requirement exists to
prevent.

Which identity a failed operation belongs to MUST be decided from a fact recorded when that operation
was SENT, never from the session state read at the moment the failure is handled. That fact SHALL be
the identity generation the credential store held when the operation was dispatched. A boolean marker
recording only THAT the operation was impersonated is not sufficient: it cannot distinguish one
impersonation from a later one, so a late failure from an ended impersonation would unwind a
different, still-valid impersonation. The generation SHALL be compared against the current one both
when the failure is handled AND immediately before any re-send, because a refresh is a network round
trip and the identity can change while it is in flight.

The rollback swaps the active credential with no network round trip, so with two or more operations in
flight the state read by the second failure already describes the operator, not the impersonated
session the operation was issued under. Consequently: an operation issued under an impersonated
session MUST NEVER be re-sent once the rollback has happened — it SHALL fail and surface its error to
its caller, because re-sending it would execute, under the operator's identity and privileges, a
request the user authored inside the target's session, with no actor claim and no impersonation audit
trail. The mirror case is equally forbidden: an operation issued as the operator's own session MUST
NOT be re-sent after an impersonation has become active, and its failure MUST NOT be mistaken for the
expiry of that impersonation credential.

A terminated operation SHALL still inform the operator. Terminating the operation without a notice
leaves the screen rendering an empty result with no indication of failure, because the client's
default watch-query error policy discards the errors. The notice SHALL be emitted by the single owner
of the recovery outcome, so that no branch can return before it.

#### Scenario: Expiry inside an impersonated session rolls back instead of signing out

- **WHEN** an operation fails with access expiry while the session is impersonated
- **THEN** the impersonation is ended and the operator's own session is restored
- **AND** the operator is informed that the impersonation ended
- **AND** the operator is not signed out

#### Scenario: Normal expiry behavior is preserved

- **WHEN** an operation fails with access expiry while the session is not impersonated
- **THEN** the client attempts a transparent refresh and retries as before
- **AND** it signs the operator out only if the refresh fails

#### Scenario: Expiry detected while navigating rolls back instead of bouncing to sign-in

- **WHEN** the operator navigates during an impersonated session whose credential has expired
- **THEN** the impersonation is ended and the operator's own session is restored
- **AND** the current account and its permissions are reloaded for the restored session
- **AND** the navigation is allowed to proceed
- **AND** the operator is not sent to the sign-in screen

#### Scenario: A guard-detected rollback over an expired operator token issues one grant

- **WHEN** the operator navigates during an impersonated session whose credential has expired AND the operator's own access token is expired too
- **THEN** exactly ONE refresh grant is sent to the backend
- **AND** the operator's session is restored and the navigation is allowed to proceed
- **AND** the operator is NOT signed out and is NOT returned to the sign-in screen

#### Scenario: Concurrent expiries roll back once

- **WHEN** several in-flight operations fail with access expiry against the same impersonation credential
- **THEN** exactly one rollback is performed
- **AND** exactly one expiry notice is shown

#### Scenario: A failed operation is never re-sent under a different identity

- **WHEN** several in-flight operations fail with access expiry against the same impersonation credential
- **THEN** none of them is re-sent after the rollback
- **AND** no request carries the operator's credential for an operation issued inside the target's session
- **AND** the operator's own tokens are not renewed on their behalf

#### Scenario: An operation issued as the operator is not re-sent under a new impersonation

- **WHEN** an operation issued as the operator's own session fails with access expiry after an impersonation has become active
- **THEN** the operation is not re-sent
- **AND** the active impersonation is not unwound, since its credential is not the one that expired
- **AND** the operator is informed that the operation did not complete

#### Scenario: A late failure does not unwind a different impersonation

- **WHEN** an operation issued during a first impersonation fails after that impersonation has ended and a second impersonation of the SAME target is active
- **THEN** the second impersonation is NOT unwound
- **AND** the operation is not re-sent

#### Scenario: An impersonation with no session to restore ends as a normal sign-out

- **WHEN** an impersonation credential expires and no stashed operator session remains
- **THEN** the client signs out and returns to the sign-in screen
- **AND** it does NOT keep attempting the rollback on every subsequent operation

#### Scenario: The rolled-back session works immediately

- **WHEN** the operator continues working after an automatic rollback
- **THEN** requests carry the operator's own restored credentials and succeed without re-authentication
