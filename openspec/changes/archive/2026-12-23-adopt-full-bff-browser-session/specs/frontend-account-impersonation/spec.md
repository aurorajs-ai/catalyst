# Spec Delta

## ADDED Requirements

### Requirement: The backend performs every impersonation transition

The client SHALL start and end an impersonation only through `POST /auth/impersonation` and `DELETE /auth/impersonation`, and SHALL hold no credential of either identity. The client SHALL NOT announce the change, reload the account or navigate until the backend confirms the new identity.

#### Scenario: Start

- **WHEN** the operator starts an impersonation and the backend accepts it
- **THEN** the session state shows the target as the account and the operator as the actor

#### Scenario: Refused start

- **WHEN** the backend refuses the impersonation
- **THEN** the operator keeps their own identity, reads the translated refusal and stays on the same page

#### Scenario: Reload during an impersonation

- **WHEN** the operator reloads the page during an impersonation
- **THEN** the session is still impersonated and can still be ended

### Requirement: The client follows an identity change that it did not start

When a response has `error: "session_identity_changed"`, the client SHALL read the session state again, reload the account and its permissions, and land on a route of the new identity. It SHALL NOT send the refused operation again. It SHALL show one notice: "the impersonation ended" when the previous state was impersonated and the new one is the same operator, and "the session changed" otherwise.

#### Scenario: The impersonation expired

- **WHEN** several operations fail because the impersonation expired
- **THEN** the operator returns to their own session, sees one notice and is not signed out
- **AND** none of those operations is sent again

#### Scenario: Another tab changed the identity

- **WHEN** a tab sends an operation after another tab started an impersonation
- **THEN** the tab shows the new identity and one notice, and the operation is not sent again

#### Scenario: Expiry found while navigating

- **WHEN** the operator navigates after the impersonation expired
- **THEN** the operator lands on a route of their own session and not on the sign-in page

### Requirement: The impersonation indicator follows the state of the backend

The admin layout SHALL display a persistent, badged indicator whenever the active session is
impersonated, and activating it MUST end the impersonation. Whether the session is impersonated MUST
come from the actor in the session state that the backend reports. The indicator MUST NOT be displayed
for a normal session. Activating the indicator MUST NOT report a success the backend did not confirm.

#### Scenario: Indicator appears while impersonating

- **WHEN** the session state identifies an acting party other than its account
- **THEN** the admin header displays the impersonation indicator

#### Scenario: Indicator is absent in a normal session

- **WHEN** the session state has no actor
- **THEN** the admin header displays no impersonation indicator

#### Scenario: Activating the indicator ends the impersonation

- **WHEN** the operator activates the indicator
- **THEN** the impersonation ends and the operator's own session is restored
- **AND** the operator is told the impersonation ended

#### Scenario: The backend cannot be reached

- **WHEN** the operator activates the indicator and the request fails
- **THEN** the indicator stays visible and the operator reads that the impersonation did not end

## MODIFIED Requirements

### Requirement: Ending an impersonation restores the operator's session

The client SHALL end an impersonation through the backend, which restores the operator's identity. The
operation MUST be idempotent. After it, the session-scoped state — the current account, its permissions, and
the navigation derived from them — MUST be re-materialized before the operator interacts with the application
again, and the operator MUST be returned to a route their own permissions allow.

#### Scenario: The original session becomes active again

- **WHEN** an impersonated session is ended
- **THEN** the session state shows the operator as the account and no actor

#### Scenario: Ending without a stash is harmless

- **WHEN** ending is attempted in a session that is not impersonated
- **THEN** the operation completes without error and the session is unchanged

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

A transition that does NOT actually happen MUST NOT apply anything: a refused start and an end of a
session that is not impersonated leave the identity unchanged, so no landing resolution, no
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

- **WHEN** an impersonation start is refused by the backend, or an end is attempted in a session that is not impersonated
- **THEN** no landing resolution is performed
- **AND** no navigation and no sidebar change occur

## REMOVED Requirements

### Requirement: Starting an impersonation stacks the operator's own credentials

**Reason**: The browser holds no credential to stack. The backend keeps both identities in the session.

**Migration**: "The backend performs every impersonation transition" and `oauth-browser-session`, "The backend keeps both identities during an impersonation".

### Requirement: Expiry of the impersonation credential returns the operator to their own session

**Reason**: The client neither sees the expiry of a token nor sends an operation again.

**Migration**: `oauth-browser-session`, "An expired impersonation returns to the operator without running the request", and "The client follows an identity change that it did not start".

### Requirement: An indicator is visible for the whole impersonated session

**Reason**: The indicator derived from the claims of a token and from a stash that the browser no longer holds.

**Migration**: "The impersonation indicator follows the state of the backend" replaces it.
