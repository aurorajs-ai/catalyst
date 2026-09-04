# frontend-account-impersonation Specification

## Purpose
Defines how the admin panel starts, displays, and ends an impersonated session — the permission-gated
entry point, the stacking of the operator's own credentials behind the impersonated ones, the
always-visible indicator, and the automatic return to the operator's session when the short-lived
impersonation credential expires.

## Requirements

### Requirement: The account list offers impersonation only to permitted operators

The admin account list SHALL offer an impersonation action per account, and that action MUST be
rendered only when the current session holds the `oAuth.credential.impersonalize` permission. The
action MUST NOT be rendered while the current session is itself impersonated, mirroring the
backend's refusal of impersonation chains, and MUST NOT be rendered for the operator's own account.
Visibility MUST react to the session's permissions as they resolve, without requiring a page reload.

#### Scenario: Permitted operator sees the action

- **WHEN** an operator whose session holds `oAuth.credential.impersonalize` opens the account list
- **THEN** each eligible account row offers an impersonation action

#### Scenario: Unpermitted operator never sees the action

- **WHEN** an operator whose session lacks the permission opens the account list
- **THEN** no account row offers an impersonation action

#### Scenario: The action is hidden inside an impersonated session

- **WHEN** the current session is impersonated
- **THEN** no account row offers an impersonation action, even though the impersonated account may hold the permission

#### Scenario: The action is hidden for one's own account

- **WHEN** an operator views the row corresponding to their own account
- **THEN** that row offers no impersonation action

### Requirement: Starting an impersonation stacks the operator's own credentials

The client SHALL, on a successful impersonation, preserve the operator's current credentials in a
second persistent slot before installing the impersonation credential as the active session, so the
original session can be restored without re-authenticating. The stash MUST survive a page reload and
MUST be refused when a stash already exists, so a second impersonation can never overwrite and lose
the operator's real session. The token store MUST remain free of any transport dependency, so the
stacking operations perform no network work of their own.

A refused stash MUST NOT be reported to the operator as a successful switch: the client MUST NOT
re-materialize session-scoped state or navigate away when the swap is refused, and MUST inform the
operator that impersonation did not start. The ACTIVE credentials remain the operator's own token in
this case — silently proceeding as if the switch happened would leave the UI behaving as though the
target's session were active while every request still carries the operator's own privileges.

#### Scenario: The original session is preserved and the impersonated one becomes active

- **WHEN** an operator starts impersonating a target account
- **THEN** the operator's previous credentials are persisted in the stash slot
- **AND** the impersonation credential becomes the active session credential

#### Scenario: The stash survives a reload

- **WHEN** the browser is reloaded during an impersonated session
- **THEN** the impersonated session is still active
- **AND** the stashed original credentials are still present

#### Scenario: A second stash is refused

- **WHEN** a stash already exists and another impersonation start is attempted
- **THEN** the attempt is refused and the existing stash is left untouched
- **AND** the client does NOT re-materialize session-scoped state and does NOT navigate away
- **AND** the operator's ACTIVE credentials remain their own, unswitched token
- **AND** the operator is informed that impersonation did not start

#### Scenario: Stacking performs no network call

- **WHEN** the stacking operations are invoked
- **THEN** no GraphQL or HTTP request is issued by the token store itself

### Requirement: An indicator is visible for the whole impersonated session

The admin layout SHALL display a persistent, badged indicator whenever the active session is
impersonated, and activating it MUST end the impersonation. Whether the session is impersonated MUST
be derived from the active access token's actor claim, not from the presence of the stash, so a stale
or hand-edited stash can never make the indicator lie. The indicator MUST NOT be displayed for a
normal session.

Activating the indicator MUST NOT report a success the client did not achieve. When there is no
stashed session to return to, the unwind does not happen — the active credential is still the
impersonation credential and the indicator is still visible — so the client MUST NOT tell the
operator they are back in their own session. With a live impersonation credential and nothing behind
it, the client SHALL end the session and return to sign-in, informing the operator why, exactly as
the expiry path does.

#### Scenario: Indicator appears while impersonating

- **WHEN** the active access token identifies an acting party other than its subject
- **THEN** the admin header displays the impersonation indicator

#### Scenario: Indicator is absent in a normal session

- **WHEN** the active access token carries no actor claim
- **THEN** the admin header displays no impersonation indicator, regardless of what the stash contains

#### Scenario: Activating the indicator ends the impersonation

- **WHEN** the operator activates the indicator
- **THEN** the impersonation ends and the operator's own session is restored
- **AND** the operator is told the impersonation ended

#### Scenario: Activating the indicator with no session to return to ends the session

- **WHEN** the operator activates the indicator while no stashed session remains
- **THEN** the client does NOT claim the operator is back in their own session
- **AND** the client signs out and returns to the sign-in screen, informing the operator why

### Requirement: Ending an impersonation restores the operator's session

The client SHALL, on ending an impersonation, restore the stashed credentials as the active session
and clear the stash. The operation MUST be idempotent and MUST NOT fail when no stash is present. On
restoring, the session-scoped state — the current account, its permissions, and the navigation
derived from them — MUST be re-materialized before the operator interacts with the application again,
and the operator MUST be returned to a route their own permissions allow.

#### Scenario: The original session becomes active again

- **WHEN** an impersonated session is ended and a stash exists
- **THEN** the stashed credentials become the active session credentials
- **AND** the stash slot is cleared

#### Scenario: Ending without a stash is harmless

- **WHEN** ending is attempted while no stash exists
- **THEN** the operation completes without error and the active session is left unchanged

#### Scenario: Session-scoped state is rebuilt after each transition

- **WHEN** a session transition occurs, whether starting or ending an impersonation
- **THEN** the current account and its permissions are reloaded for the new session
- **AND** the navigation reflects the new session's permissions
- **AND** the operator lands on a route the new session is permitted to open

### Requirement: Each impersonation transition lands on the new session's role preferences

The client SHALL, on both impersonation transitions — starting an impersonation and ending it — resolve the landing route and the sidebar preference from the account of the session that just became active, instead of always navigating to the application root. The resolution MUST follow the precedence and the safe-path validation defined by the capability `frontend-role-ui-preferences`, and the navigation MUST wait until the reloaded account has settled, so the operator never lands on a route computed from the session they just left.

This requirement refines, and does not relax, the existing guarantee that the operator is returned to
a route their own permissions allow: a resolved route the session may not open is denied by the
existing permission gating and degrades to the application root, exactly once. Server-side
enforcement stays authoritative (BR-HUB-APP-004), and the impersonation vetoes, credential TTL, and
audit trail are untouched (BR-OAUTH-CREDENTIAL-001, BR-OAUTH-CREDENTIAL-002, BR-OAUTH-CREDENTIAL-003).

A transition that does NOT actually happen MUST NOT apply anything: a refused stash and an unwind
with no stashed session leave the active credential unchanged, so no landing resolution, no
navigation, and no sidebar change may be performed on those paths.

#### Scenario: Starting an impersonation lands on the target's role redirection

- **WHEN** an operator starts impersonating an account whose first role declares `defaultRedirection: '/production'`
- **THEN** the account of the impersonated session is reloaded
- **AND** the operator lands on `/production`

#### Scenario: Ending an impersonation lands on the operator's own role redirection

- **WHEN** the operator ends the impersonation and their own first role declares `defaultRedirection: '/dashboard'`
- **THEN** the operator's account is reloaded
- **AND** the operator lands on `/dashboard`

#### Scenario: A session without role redirection still lands on the application root

- **WHEN** a transition completes and no role of the new session carries a `defaultRedirection`
- **THEN** the user lands on `/`, as before

#### Scenario: The sidebar preference of the new session is applied

- **WHEN** the account that becomes active declares `hasHiddenVerticalNavigation` on any of its roles
- **THEN** the sidebar is collapsed for that session
- **AND** the sidebar and its toggle remain rendered

#### Scenario: Ending an impersonation of a hidden-nav account restores the operator's own sidebar state

- **WHEN** an operator whose own roles do NOT hide the navigation impersonates an account whose role
  DOES, and then ends the impersonation
- **THEN** the sidebar is restored to the state it was in before the impersonation forced it closed,
  not left collapsed for the operator's own session — a role-forced collapse on the impersonated
  account MUST NOT persist, via the `sidebar_state` cookie, into the operator's own session

#### Scenario: A forbidden target route degrades to the application root

- **WHEN** the resolved landing route names a permission-gated route the new session does not hold
- **THEN** the permission gating redirects the user to the application root, exactly once

#### Scenario: A refused transition applies nothing

- **WHEN** an impersonation start is refused because a stash already exists, or an unwind is attempted with no stashed session
- **THEN** no landing resolution is performed
- **AND** no navigation and no sidebar change occur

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

### Requirement: Impersonation copy is fully translated

Every string this capability introduces — the list action, the indicator label and tooltip, the
rollback confirmation, the expiry notice, the notice shown when there is no session left to return
to, and the copy for EVERY refusal the backend can answer with
(privileged target, chained impersonation, own account, target that cannot be impersonated, target
without a client, permission refresh failure, capability unavailable) — MUST be resolved through the
translation system in every language the panel ships, and MUST NOT appear as a raw key or an
untranslated literal in any of them.

A refusal MUST carry a translation key that the panel's catalog actually resolves: a refusal whose
key is absent surfaces the raw key, and one with neither a key nor a message surfaces `undefined` —
both are defects, not degraded modes. Refusal copy MUST NOT reveal whether a target account exists,
so the unknown and inactive cases MUST share one neutral message. The refusal keys MUST live in a
scope that is already loaded when the refusal can occur, so no refusal can race its own catalog.

#### Scenario: Copy resolves in every shipped language

- **WHEN** the panel is displayed in any language it ships
- **THEN** every impersonation string renders as translated text
- **AND** no raw translation key is displayed

#### Scenario: A refused impersonation is shown as translated copy

- **WHEN** the backend refuses an impersonation and the client surfaces the refusal
- **THEN** the operator reads the translated refusal for that specific cause
- **AND** neither a raw translation key nor `undefined` is displayed

#### Scenario: Refusal copy is not an account-existence oracle

- **WHEN** the refusal is that the target account cannot be impersonated
- **THEN** the message does not disclose whether the account exists or is merely inactive
