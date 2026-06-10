## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Dashboard read path open to any authenticated user

The system SHALL authorize the dashboard's `hubGetApps` query with bare `@Auth()` (authentication
only, no permission argument) so any authenticated user can load their own HUB landing. This replaces
the inherited `@Auth('hub.app.get')` gate that returned 403 for users without `hub.app.*` permissions.
The administrative `hub/app` CRUD operations (create, update, delete) MUST keep their existing
permission gates.

#### Scenario: A non-admin user loads the dashboard

- **WHEN** an authenticated user without `hub.app.*` permissions opens the HUB dashboard
- **THEN** `hubGetApps` authorizes the request via bare `@Auth()` and returns the active apps instead
  of a 403

#### Scenario: Admin CRUD remains permission-gated

- **WHEN** any client invokes a `hub/app` create, update, or delete operation
- **THEN** the operation still requires its existing `hub.app.*` permission, unchanged by this change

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
