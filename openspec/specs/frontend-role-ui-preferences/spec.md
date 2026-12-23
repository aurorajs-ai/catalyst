# frontend-role-ui-preferences Specification

## Purpose

Defines how the client turns the role-provided UI preferences of the authenticated session — the
default landing route and the hidden-vertical-navigation flag — into observable behavior: where the
user lands after a session is materialized, how an untrusted redirection value is rejected, and when
the sidebar starts collapsed.

## Requirements

### Requirement: The landing route follows an explicit precedence

The client SHALL resolve the landing route of a materialized session by the following precedence, stopping at the first step that yields a value the safe-path check accepts: (1) the explicit redirection requested by the flow that started the session (the `redirectURL` query parameter of the sign-in screen), (2) the `defaultRedirection` of the FIRST role of the session that carries a non-empty value, in the order the roles are delivered by the server, (3) the application root `/`. A value rejected by the safe-path check MUST NOT be navigated to and MUST fall through to the next step, never abort the navigation. An empty string is treated the same as `null` — a role with `defaultRedirection: ''` carries no redirection.

The session's roles are read from the loaded account, so the same precedence applies to every session
regardless of how it was materialized. Role order is the server's order; the client MUST NOT reorder,
rank, or otherwise arbitrate between two roles that both carry a redirection.

#### Scenario: Explicit redirection wins over the role preference

- **WHEN** a session is materialized from a sign-in carrying `?redirectURL=/reports/overview`
- **AND** the session's first role declares `defaultRedirection: '/dashboard'`
- **THEN** the user lands on `/reports/overview`

#### Scenario: The first role with a redirection decides when there is no explicit one

- **WHEN** a session is materialized with no explicit redirection
- **AND** the session's roles are delivered as `[{ defaultRedirection: null }, { defaultRedirection: '/production' }]`
- **THEN** the user lands on `/production`

#### Scenario: No role redirection lands on the application root

- **WHEN** a session is materialized with no explicit redirection
- **AND** no role of the session carries a `defaultRedirection`
- **THEN** the user lands on `/`

#### Scenario: A session with no roles at all lands on the application root

- **WHEN** a session is materialized and the loaded account exposes an empty role list
- **THEN** the user lands on `/`

### Requirement: Only internal paths are accepted as a landing route

The client SHALL validate EVERY candidate landing value — the explicit redirection and the role-provided one alike — with the same safe-path check, and MUST accept only a path that begins with a single `/`, rejecting absolute URLs (`http://`, `https://`), protocol-relative values (`//host`), and any value containing a backslash. A rejected value MUST fall through to the next precedence step, and the user MUST NOT be navigated out of the application.

The `defaultRedirection` field accepts external absolute URLs at the data level; this requirement
states that the client deliberately ignores them rather than following them. An operator who stores
an external URL sees the next precedence step apply, not an external navigation.

#### Scenario: An external role redirection is ignored

- **WHEN** the session's only role declares `defaultRedirection: 'https://external-app.example/portal'`
- **THEN** the user lands on `/`
- **AND** the browser is not navigated to the external origin

#### Scenario: A protocol-relative role redirection is ignored

- **WHEN** the session's only role declares `defaultRedirection: '//evil.example/steal'`
- **THEN** the user lands on `/`

#### Scenario: A relative role redirection without a leading slash is ignored

- **WHEN** the session's only role declares `defaultRedirection: 'dashboard'`
- **THEN** the user lands on `/`

#### Scenario: The same check governs the explicit redirection

- **WHEN** a sign-in carries `?redirectURL=https://evil.example`
- **AND** the session's first role declares `defaultRedirection: '/dashboard'`
- **THEN** the explicit value is rejected and the user lands on `/dashboard`

### Requirement: Navigation waits until the account load settles

The client SHALL NOT navigate to the landing route until the load of the current account has settled, so the route is never computed from an empty or previous-session account. A load that settles in FAILURE MUST also release the wait, and the resolution then proceeds with no role data — yielding the explicit redirection if present and `/` otherwise — so a failing account query never leaves the user stranded on the screen that started the session.

The wait MUST be bounded: a load that never settles at all — neither success nor a caught failure, e.g. a stalled network request — MUST still release the wait once a fixed timeout elapses, and the resolution then proceeds exactly as the failure case does (the explicit redirection if present, `/` otherwise, no sidebar instruction), because it has no settled role data to trust either.

#### Scenario: Navigation is deferred while the account is loading

- **WHEN** a session is materialized and the account load is still in flight
- **THEN** no landing navigation has happened yet

#### Scenario: Navigation happens once the load resolves

- **WHEN** the account load resolves with the session's roles
- **THEN** the user is navigated to the route the precedence resolves

#### Scenario: A failed account load still navigates

- **WHEN** the account load settles in failure
- **THEN** the user is navigated to the explicit redirection if one was requested, and to `/` otherwise
- **AND** the user is not left on the sign-in screen

#### Scenario: A stale readiness state cannot short-circuit the wait

- **WHEN** a session is materialized while an account from a PREVIOUS session was already loaded
- **THEN** the landing route is computed from the newly loaded account, not from the previous one

#### Scenario: A load that never settles still navigates after the timeout

- **WHEN** the account load neither resolves nor fails before the bounded wait elapses
- **THEN** the user is navigated to the explicit redirection if one was requested, and to `/` otherwise
- **AND** no sidebar instruction is raised for that materialization

### Requirement: Role preferences are applied once per session materialization

The client SHALL apply the role UI preferences exactly once for each session materialization, and the materialization points are exactly four: a successful sign-in, the start of an impersonation, the end of an impersonation, and an identity change that the client did not start and follows (`frontend-account-impersonation`). Re-opening the application with an existing valid session (cold boot or page reload), a transparent token refresh, and any guard-driven session recovery MUST NOT trigger a landing navigation, so the user is never pulled away from the route they requested.

The guard-driven recovery path in particular MUST keep its existing contract of never navigating: it
resolves the navigation the guard is already handling.

#### Scenario: Cold boot does not redirect

- **WHEN** the user reloads the browser on `/iam/accounts` with a valid existing session
- **THEN** the account is loaded as before
- **AND** the user stays on `/iam/accounts`

#### Scenario: A transparent refresh does not redirect

- **WHEN** an expired access token is renewed transparently while the user works on a route
- **THEN** no landing navigation occurs

#### Scenario: A guard-driven recovery does not redirect

- **WHEN** a route guard recovers the session during a navigation
- **THEN** no landing navigation is issued and the navigation the guard is resolving proceeds

#### Scenario: Each materialization applies the preferences again

- **WHEN** a user signs in, starts an impersonation, and ends it
- **THEN** the preferences are resolved and applied once for each of the three transitions, against the account of the session that just became active

#### Scenario: A followed identity change applies the preferences

- **WHEN** a request of a tab is refused because the identity of the session changed in another tab
- **THEN** the tab loads the new account and its preferences are resolved and applied once

### Requirement: A forbidden landing route degrades to the application root

The client SHALL treat a role redirection like any other navigation: when the resolved landing route names a route the session's permissions do not allow, the existing permission gating denies it and sends the user to the application root, exactly once, with no navigation loop. The client MUST NOT pre-filter the landing route against the permission set, because the server remains the authority on what the session may open (per BR-HUB-APP-004 and BR-HUB-APP-016).

#### Scenario: A forbidden role redirection bounces once

- **WHEN** the session's role declares a `defaultRedirection` pointing at a permission-gated route the session does not hold
- **THEN** the landing navigation is attempted
- **AND** the permission gating redirects the user to the application root
- **AND** no further landing navigation is issued (no loop)

#### Scenario: A landing route the session may open activates normally

- **WHEN** the resolved landing route is permitted for the session
- **THEN** the route activates and no bounce occurs

### Requirement: The sidebar starts collapsed when a role hides the vertical navigation

The client SHALL collapse the sidebar once per session materialization when AT LEAST ONE role of the session declares `hasHiddenVerticalNavigation` as true, treating a null value as false. The sidebar and its toggle MUST remain rendered — sign-out lives inside the sidebar, so hiding it entirely would strand the user — and the collapse MUST be applied through the same mechanism the user's own toggle uses, so the user's subsequent choice persists and wins for the rest of the session.

When no role of the CURRENT materialization declares the flag AND no earlier materialization forced
a collapse still pending restoration, the client MUST NOT force any sidebar state: the user's
persisted preference is left exactly as it was.

When no role of the CURRENT materialization declares the flag BUT an earlier materialization forced
a collapse that was never the user's own choice, the client MUST restore the sidebar to the state it
was in immediately before that force — a forced collapse MUST NOT persist (via the `sidebar_state`
cookie the user's own toggle also writes) across an unrelated later session, such as an operator's
own session after ending the impersonation of a hidden-nav account. The state to restore is captured
at the moment the collapse was forced, not re-derived later; a materialization that forces a SECOND
collapse before the first is ever restored MUST NOT overwrite the ORIGINAL captured state.

#### Scenario: One role with the flag collapses the sidebar

- **WHEN** a session is materialized and any of its roles declares `hasHiddenVerticalNavigation: true`
- **THEN** the sidebar is collapsed
- **AND** the sidebar and its toggle are still rendered

#### Scenario: A null flag is treated as false

- **WHEN** every role of the session declares `hasHiddenVerticalNavigation` as null or false
- **THEN** the sidebar state is left untouched

#### Scenario: The user regains control after entry

- **WHEN** the sidebar was collapsed on entry and the user expands it
- **THEN** the sidebar stays expanded for the rest of the session
- **AND** the preference persists across reloads of that session

#### Scenario: The rule is re-applied on the next materialization

- **WHEN** an operator whose own roles do not hide the navigation impersonates an account whose role does
- **THEN** the sidebar is collapsed for the impersonated session

#### Scenario: A forced collapse is undone by the next materialization that does not request it

- **WHEN** a materialization forces the sidebar collapsed because a role declares `hasHiddenVerticalNavigation: true`
- **AND** a LATER materialization's session has no role declaring the flag
- **THEN** the sidebar is restored to the state it was in immediately before the forced collapse,
  not left forced closed

#### Scenario: Two consecutive forced collapses keep the ORIGINAL state to restore

- **WHEN** a materialization forces the sidebar collapsed
- **AND** a SECOND materialization ALSO forces it collapsed before any later one has restored it
- **THEN** the state a later non-collapsing materialization restores is the one captured before the
  FIRST forced collapse, not the (already-collapsed) state the second one observed
