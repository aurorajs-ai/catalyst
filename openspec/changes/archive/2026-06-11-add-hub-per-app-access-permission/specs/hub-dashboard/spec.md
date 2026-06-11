## MODIFIED Requirements

### Requirement: Dashboard read path open to any authenticated user

The system SHALL authorize the dashboard's `hubGetApps` query with `hub.dashboard.access` (a
dedicated permission seeded for any authenticated user who should see the HUB dashboard), replacing
the inherited `@Auth('hub.app.get')` gate that returned 403 for users without `hub.app.*` permissions.
The administrative `hub/app` CRUD operations (create, update, delete) MUST keep their existing
permission gates. This change does NOT alter the `hub.dashboard.access` gate (BR-HUB-APP-004 unchanged):
the gate remains the level-1 authorization. AFTER authorization succeeds, `hubGetApps` SHALL additionally
apply a server-side visibility filter (level 2) that returns only the apps whose per-app permission
`<code>.access` is present in the caller's `@CurrentAccount().dPermissions.all`. To do so,
`hubGetApps` SHALL thread `@CurrentAccount()` through both transports (resolver and controller) into the
handler — mirroring the existing `toggle-favorite` / `my-preferences` threading — whereas previously the
read path passed only `@Timezone`. The visibility-filter behavior is specified in full in the
`hub-per-app-access` capability (implements BR-HUB-APP-004, reinforced — the gate is unchanged and the
filter runs strictly after authorization).

#### Scenario: A non-admin user loads the dashboard

- **WHEN** an authenticated user without `hub.app.*` permissions opens the HUB dashboard
- **THEN** `hubGetApps` authorizes the request via `hub.dashboard.access` and returns the active apps instead
  of a 403

#### Scenario: Admin CRUD remains permission-gated

- **WHEN** any client invokes a `hub/app` create, update, or delete operation
- **THEN** the operation still requires its existing `hub.app.*` permission, unchanged by this change

#### Scenario: Visibility filter runs after authorization

- **WHEN** an authenticated user holding `hub.dashboard.access` opens the dashboard
- **THEN** `hubGetApps` first authorizes via `hub.dashboard.access`, then filters the returned apps to
  those whose `<code>.access` permission is in the caller's `dPermissions.all`

#### Scenario: CurrentAccount threaded into the read path

- **WHEN** the `hubGetApps` query or REST endpoint is invoked
- **THEN** both transports pass `@CurrentAccount()` into the handler so the handler can apply the
  per-app visibility filter
