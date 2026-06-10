# permission-gated-navigation Specification

## Purpose
TBD - created by archiving change add-permission-gated-navigation. Update Purpose after archive.
## Requirements
### Requirement: Navigation items declare an optional required permission

`NavItem` and `NavSubItem` SHALL each accept an optional `permission?: string` field that names the
permission the session must hold for the entry to be visible; an entry WITHOUT a `permission` MUST stay
always-visible so existing untagged navigation (iam, o-auth) keeps rendering unchanged.

#### Scenario: Untagged item stays visible

- **WHEN** a `NavItem` or `NavSubItem` has no `permission`
- **THEN** it is rendered regardless of the session's permissions

#### Scenario: Tagged item visible only when the permission is held

- **WHEN** a nav entry declares `permission: 'X'`
- **AND** the session's permission set contains `'X'`
- **THEN** the entry is rendered

#### Scenario: Tagged item hidden when the permission is absent

- **WHEN** a nav entry declares `permission: 'X'`
- **AND** the session's permission set does not contain `'X'`
- **THEN** the entry is not rendered

### Requirement: Sidebar groups gate on the group permission AND on having permitted children

A sidebar group (a `NavItem` with `items`) SHALL be rendered only when the session holds the group's
own `permission` (when one is declared) AND at least one child survives its own permission filter; a
group whose children are all filtered out MUST be hidden even when the group permission is held, so an
empty group is never shown.

#### Scenario: Group with held permission and at least one permitted child is shown

- **WHEN** the group declares `permission: 'G'` and the session holds `'G'`
- **AND** at least one child has no permission or a held permission
- **THEN** the group is rendered with only its permitted children

#### Scenario: Group hidden when its permission is absent

- **WHEN** the group declares `permission: 'G'` and the session does not hold `'G'`
- **THEN** the group is not rendered, regardless of its children

#### Scenario: Group with held permission but no permitted children is hidden

- **WHEN** the group declares `permission: 'G'` and the session holds `'G'`
- **AND** every child is filtered out by its own permission
- **THEN** the group is not rendered

### Requirement: Sidebar renders permitted entries only after permissions resolve

The sidebar SHALL derive its visible navigation reactively from the session permission set and MUST NOT
render permission-dependent entries until the session's permissions have resolved, so the user does not
see a flash of forbidden items during the async post-login load.

#### Scenario: Neutral state before permissions resolve

- **WHEN** the session's permissions have not yet resolved
- **THEN** the sidebar does not render permission-dependent entries (a neutral / pending state is shown)

#### Scenario: Permitted entries appear once permissions resolve

- **WHEN** the session's permissions resolve
- **THEN** the sidebar recomputes and shows exactly the entries the session is permitted to see

#### Scenario: Filtering recomputes when the permission set changes

- **WHEN** the session permission signal changes (e.g. a new sign-in establishes a different set)
- **THEN** the sidebar recomputes the visible navigation from the new set

### Requirement: A reusable permission guard protects routes by required permission

The framework SHALL provide a functional `permissionGuard(permission: string)` factory in `@aurora`,
next to `authenticationGuard`, usable as a `CanActivate` / `CanMatch` guard; it MUST depend only on the
session port abstraction and the router (no IAM / app coupling), allow navigation when the session holds
the permission, and redirect to the application landing route when it does not.

#### Scenario: Navigation allowed when the permission is held

- **WHEN** a route is protected by `permissionGuard('X')`
- **AND** the session holds `'X'`
- **THEN** navigation to the route is allowed

#### Scenario: Navigation denied and redirected when the permission is absent

- **WHEN** a route is protected by `permissionGuard('X')`
- **AND** the session does not hold `'X'`
- **THEN** navigation is denied and redirected to the application landing route

### Requirement: The permission guard awaits the asynchronous permission load

The permission guard SHALL wait for the session's permissions to resolve before deciding, so a
navigation that fires during the async post-login window is evaluated against the loaded permission set
and never rejected on a not-yet-loaded (empty) set.

#### Scenario: Guard defers until permissions resolve

- **WHEN** a guarded route resolves while the session's permissions are still loading
- **THEN** the guard waits for the permissions to resolve before allowing or redirecting

#### Scenario: Decision uses the resolved set, not the loading state

- **WHEN** the permissions resolve to a set that contains the required permission
- **AND** the guard had been waiting because the load was in flight
- **THEN** the guard allows navigation

### Requirement: The HUB navigation and routes are gated by HUB permissions

The HUB SHALL be the first consumer of permission-gated navigation: the HUB sidebar group requires
`hub.access`, the Dashboard child requires `hub.dashboard.access` (mirroring the server-side enforcement
documented in BR-HUB-APP-004), the Apps child requires `hub.app.get`; the HUB dashboard route MUST be
guarded by `hub.dashboard.access` and the HUB app list/detail routes by `hub.app.get`.

#### Scenario: Full-permission user sees the whole HUB group

- **WHEN** the session holds `hub.access`, `hub.dashboard.access`, and `hub.app.get`
- **THEN** the HUB group is shown with both the Dashboard and Apps children
- **AND** the dashboard and app routes are navigable

#### Scenario: Dashboard-only user sees only the Dashboard child

- **WHEN** the session holds `hub.access` and `hub.dashboard.access` but not `hub.app.get`
- **THEN** the HUB group is shown with only the Dashboard child
- **AND** navigating to the app route is denied and redirected

#### Scenario: User without HUB child permissions does not see the HUB group

- **WHEN** the session holds `hub.access` but neither `hub.dashboard.access` nor `hub.app.get`
- **THEN** the HUB group is not rendered

#### Scenario: Frontend gating mirrors but does not replace server enforcement

- **WHEN** the session lacks `hub.dashboard.access` yet reaches the dashboard data endpoint directly
- **THEN** the server still enforces the permission and returns 403 (per BR-HUB-APP-004), independent of the frontend gating
