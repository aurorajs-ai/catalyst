## Purpose

This capability is the HUB's landing screen: a responsive grid of app-launcher cards for every active
registered application, letting any authenticated user open a satellite application, see their
favorited apps floated to the top, and reorder them — merging the catalog (`hubGetApps`) with the
caller's own preferences (`my-preferences`) client-side, with optimistic favorite/reorder updates that
revert on failure. It exists separately from `hub-app-registry` (the admin catalog) and
`hub-app-favorites` (the preference pivot) because it is the composition layer: the read path that any
authenticated user can reach (gated by `hub.launchpad.access` plus a per-app visibility filter), not
an administrative surface, and the UI that actually renders and merges those two other capabilities'
data.

## Requirements

### Requirement: HUB dashboard app launcher

The system SHALL present a HUB dashboard that renders the active registered applications as a
responsive grid of app cards, acting as an app launcher into each satellite application, with the
current user's favorited apps floated to the top of the grid and each group arranged in the user's
personal order.

#### Scenario: Render the grid of registered apps

- **WHEN** an authenticated user opens the HUB dashboard and active apps exist
- **THEN** the dashboard renders one card per active `HubApp`, ordered favorites first then
  non-favorites, and within each group by the user's personal preference `sort` ascending, falling back
  to the global `HubApp.sort` ascending nulls-last for apps the user has no preference row for
- **AND** the grid reflows responsively across mobile, tablet, and desktop breakpoints

#### Scenario: App card content

- **WHEN** a card is rendered for a `HubApp`
- **THEN** the card shows the app's `name`, its `icon` (or a generic fallback when `icon` is null), its `description`, and uses `color` as the visual accent (or the platform primary when `color` is null)
- **AND** the card shows a favorite star reflecting whether the current user has favorited the app

#### Scenario: Favorites float to the top within a single grid

- **WHEN** the dashboard renders apps where some are favorited by the current user
- **THEN** all favorited apps appear before all non-favorited apps in the same grid
- **AND** within the favorited group and within the non-favorited group the apps follow the user's
  personal preference `sort` ascending, falling back to the global `HubApp.sort` ascending nulls-last
  for apps without a preference row

### Requirement: Launch a satellite application

The system SHALL let the user open a registered application from its card by navigating to the app's
`url`.

#### Scenario: Open an app from its card

- **WHEN** the user activates an app card
- **THEN** the browser navigates to that app's `url`

### Requirement: Dashboard loading and empty states

The system SHALL communicate loading progress and the absence of registered apps explicitly, never
leaving a blank surface.

#### Scenario: Loading state while fetching

- **WHEN** the dashboard is fetching the list of apps
- **THEN** it shows a loading indicator until the data resolves

#### Scenario: Empty state when no apps are registered

- **WHEN** the dashboard resolves with zero active apps
- **THEN** it shows an empty-state message instead of an empty grid

### Requirement: HUB navigation and i18n

The system SHALL expose the HUB module in the admin sidebar navigation with the icon declared in the
schema and SHALL provide its UI strings under a dedicated translation scope in Spanish and English.

#### Scenario: Sidebar entry for the HUB

- **WHEN** the admin layout renders the sidebar
- **THEN** a HUB entry is present using the schema-declared icon (`mat_outline:apps` / `mat_solid:apps`) and links into the HUB routes

#### Scenario: Translated dashboard strings

- **WHEN** the dashboard renders under language `es` or `en`
- **THEN** its labels resolve from the `hub` translation scope for the active language

### Requirement: Dashboard read path open to any authenticated user

The system SHALL authorize the dashboard's `hubGetApps` query with `hub.launchpad.access` (a
dedicated permission seeded for any authenticated user who should see the HUB dashboard), replacing
the inherited `@Auth('hub.app.get')` gate that returned 403 for users without `hub.app.*` permissions.
The administrative `hub/app` CRUD operations (create, update, delete) MUST keep their existing
permission gates. This change does NOT alter the `hub.launchpad.access` gate (BR-HUB-APP-004 unchanged):
the gate remains the level-1 authorization. AFTER authorization succeeds, `hubGetApps` SHALL additionally
apply a server-side visibility filter (level 2) that returns only the apps whose per-app permission
`hub.app.<code>.access` is present in the caller's `@CurrentAccount().dPermissions.all`. To do so,
`hubGetApps` SHALL thread `@CurrentAccount()` through both transports (resolver and controller) into the
handler — mirroring the existing `toggle-favorite` / `my-preferences` threading — whereas previously the
read path passed only `@Timezone`. The visibility-filter behavior is specified in full in the
`hub-per-app-access` capability (implements BR-HUB-APP-004, reinforced — the gate is unchanged and the
filter runs strictly after authorization).

#### Scenario: A non-admin user loads the dashboard

- **WHEN** an authenticated user without `hub.app.*` permissions opens the HUB dashboard
- **THEN** `hubGetApps` authorizes the request via `hub.launchpad.access` and returns the active apps instead
  of a 403

#### Scenario: Admin CRUD remains permission-gated

- **WHEN** any client invokes a `hub/app` create, update, or delete operation
- **THEN** the operation still requires its existing `hub.app.*` permission, unchanged by this change

#### Scenario: Visibility filter runs after authorization

- **WHEN** an authenticated user holding `hub.launchpad.access` opens the dashboard
- **THEN** `hubGetApps` first authorizes via `hub.launchpad.access`, then filters the returned apps to
  those whose `hub.app.<code>.access` permission is in the caller's `dPermissions.all`

#### Scenario: CurrentAccount threaded into the read path

- **WHEN** the `hubGetApps` query or REST endpoint is invoked
- **THEN** both transports pass `@CurrentAccount()` into the handler so the handler can apply the
  per-app visibility filter

### Requirement: Dashboard merges preferences client-side

The system SHALL fetch the active apps and the current user's preferences in parallel and merge them
client-side, deriving each app's favorite state and personal `sort` from the preference rows, without
sending any account identifier from the client.

#### Scenario: Parallel fetch and merge

- **WHEN** the dashboard loads
- **THEN** it fetches the active apps (`hubGetApps`) and the current user's preferences
  (`my-preferences`) in parallel and renders each card with its favorite state and personal order
  derived from the preference rows

#### Scenario: Optimistic toggle with revert on error

- **WHEN** the user toggles a card's favorite star
- **THEN** the dashboard updates the favorite state and the ordering optimistically and calls
  `toggle-favorite`
- **AND** if the server call fails, the dashboard reverts the optimistic change to the prior state

#### Scenario: Optimistic reorder with revert on error

- **WHEN** the user drags a card to a new position within its group
- **THEN** the dashboard reorders that group optimistically and calls `reorder-apps` with the new
  ordered `appId[]`
- **AND** if the server call fails, the dashboard reverts the group to the prior order

#### Scenario: Reorder after a successful favorite toggle

- **WHEN** a favorite toggle succeeds
- **THEN** the toggled app moves into or out of the favorites group and the grid re-renders with the
  favorites-first, personal-order ordering
