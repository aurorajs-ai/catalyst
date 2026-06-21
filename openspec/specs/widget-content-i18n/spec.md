# widget-content-i18n Specification

## Purpose
TBD - created by archiving change add-widget-content-i18n. Update Purpose after archive.
## Requirements
### Requirement: Widget content text is declared as full i18n keys
Widget content strings — table column headers and the table footer link label — SHALL be declared in the widget definition as full Transloco i18n keys (e.g. `o-auth.access-token.Token`), never as literal display text, so that content follows the active language and reuses the bounded-context translations already defined for the full-list pages.

#### Scenario: Column header declared as a key
- **WHEN** a `defineTableWidget` definition sets a column `header` to `o-auth.access-token.Token`
- **THEN** the rendered table column shows the translation of that key in the active language, not the literal string `o-auth.access-token.Token`

#### Scenario: No duplication of existing field labels
- **WHEN** a widget column refers to a field already translated in its bounded-context scope
- **THEN** the widget reuses that existing key and no duplicate translation entry is added to the dashboard scope

### Requirement: Dashboard auto-loads the i18n scopes its widgets require
The dashboard page SHALL derive the set of Transloco scopes from the full keys declared by the widgets it currently shows (the first dot-segment of each key from `translation`, `description`, `link.label`, `columns[].header`, and the chart `i18nLabelKeyPrefix`), load those scopes, and gate the widget grid render until they are available, re-loading them when the language changes.

#### Scenario: Scope derived and loaded before render
- **WHEN** the dashboard shows a widget whose keys reference the `o-auth` scope
- **THEN** the dashboard loads the `o-auth` scope and does not render the widget grid until that scope is ready, so no raw translation keys flash on screen

#### Scenario: Language change reloads scopes
- **WHEN** the user switches the active language
- **THEN** the dashboard reloads the derived scopes for the new language and the widget content updates to the new language

#### Scenario: New bounded context needs no dashboard edit
- **WHEN** a newly registered widget from another bounded context declares keys for a scope not previously loaded
- **THEN** the dashboard derives and loads that scope automatically without any change to the dashboard page code

### Requirement: Table widget resolves column header keys reactively
The `table-widget` archetype SHALL resolve each column `header` as an i18n key at render time and MUST re-resolve it when the active language changes, without re-fetching widget data.

#### Scenario: Header reacts to language switch
- **WHEN** the active language changes while a table widget is visible
- **THEN** the column headers re-render in the new language

### Requirement: Chart widget translates category labels only when opted in
The `chart-widget` archetype SHALL translate each data-point category name only when its definition sets `i18nLabels: true`, resolving the key as `i18nLabelKeyPrefix + name` with a fallback to the raw name when no translation exists, and MUST leave the name untouched when `i18nLabels` is absent or false.

#### Scenario: Opted-in enum labels are translated
- **WHEN** a chart definition sets `i18nLabels: true` and `i18nLabelKeyPrefix: 'o-auth.client.GrantType.'` and a data point name is `AUTHORIZATION_CODE`
- **THEN** the chart and its tooltip display the translation of `o-auth.client.GrantType.AUTHORIZATION_CODE`

#### Scenario: Missing translation falls back to raw code
- **WHEN** `i18nLabels` is enabled but the composed key has no translation (e.g. an `UNKNOWN` code with no key)
- **THEN** the chart displays the raw data-point name instead of an empty or broken label

#### Scenario: Non-opted chart is unchanged
- **WHEN** a chart definition does not set `i18nLabels`
- **THEN** the chart renders its data-point names exactly as the data mapper produced them, with no translation attempted

### Requirement: Data mappers stay free of i18n concerns
Widget data mappers SHALL continue to emit raw domain values (e.g. enum codes) and MUST NOT depend on the translation service, keeping i18n resolution in the presentation layer.

#### Scenario: Mapper emits raw code
- **WHEN** the chart data mapper processes a backend response
- **THEN** it produces data-point names as raw enum codes (e.g. `SERVICE`, `AUTHORIZATION_CODE`) with no translation applied in the mapper

### Requirement: Footer link label defaults to a shared dashboard key
The widget footer link label (`AuroraWidgetLink.label`) SHALL be optional and, when omitted, MUST default to the shared key `dashboard.widgets.SeeFullList`, while still allowing a widget to override it with another full i18n key.

#### Scenario: Default generic label
- **WHEN** a widget defines a `link` with a route but no `label`
- **THEN** the footer link renders the translation of `dashboard.widgets.SeeFullList` ("Ver listado completo" / "See full list")

#### Scenario: Explicit override
- **WHEN** a widget defines `link.label` with a specific full i18n key
- **THEN** the footer link renders the translation of that key instead of the default

