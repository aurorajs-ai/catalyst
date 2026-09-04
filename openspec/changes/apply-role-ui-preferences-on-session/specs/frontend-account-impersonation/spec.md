## ADDED Requirements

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
