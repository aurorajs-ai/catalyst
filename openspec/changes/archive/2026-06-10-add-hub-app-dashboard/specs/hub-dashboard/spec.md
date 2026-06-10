## ADDED Requirements

### Requirement: HUB dashboard app launcher

The system SHALL present a HUB dashboard that renders the active registered applications as a
responsive grid of app cards, acting as an app launcher into each satellite application.

#### Scenario: Render the grid of registered apps

- **WHEN** an authenticated user opens the HUB dashboard and active apps exist
- **THEN** the dashboard renders one card per active `HubApp`, ordered by `sort` ascending with un-sorted apps last
- **AND** the grid reflows responsively across mobile, tablet, and desktop breakpoints

#### Scenario: App card content

- **WHEN** a card is rendered for a `HubApp`
- **THEN** the card shows the app's `name`, its `icon` (or a generic fallback when `icon` is null), its `description`, and uses `color` as the visual accent (or the platform primary when `color` is null)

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
