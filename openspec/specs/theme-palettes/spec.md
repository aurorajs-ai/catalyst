# theme-palettes Specification

## Purpose

Defines the frontend's switchable family of token-bound UI palettes (e.g. `theme-neutral`, `theme-amber-minimal`): how a palette is scoped and selected, how the active palette is resolved (build default → user choice → fallback) without a flash on load, how palette changes propagate to the UI and to canvas-based charts, and how a new TweakCN export is adopted programmatically. The palette axis is orthogonal to the existing light/dark axis.

## Requirements

### Requirement: Token-bound scoped palette family
The system SHALL define each UI palette as a self-contained, class-scoped set of CSS custom properties — `:root .theme-<name>` for light and `:root.dark .theme-<name>` for dark — so the active palette is selected by a single `theme-<name>` class on `<body>`, orthogonal to the light/dark `.dark` class on `<html>`.

#### Scenario: Light palette applies
- **WHEN** `<body>` carries `theme-neutral` and `<html>` has no `dark` class
- **THEN** the neutral light token values are in effect across the UI

#### Scenario: Palette and dark axis are orthogonal
- **WHEN** `<body>` carries `theme-amber-minimal` and `<html>` has the `dark` class
- **THEN** the amber-minimal dark token values are in effect, without changing the dark toggle behavior

### Requirement: Runtime palette switching with persistence
The system SHALL let a user switch the active palette at runtime from the header, persist the choice, and restore it on reload.

#### Scenario: Switch applies immediately
- **WHEN** the user selects a different palette in the header control
- **THEN** the `theme-<name>` class on `<body>` is swapped and the UI re-themes without reload

#### Scenario: Choice survives reload
- **WHEN** the user has selected a palette and reloads the app
- **THEN** the previously selected palette is restored from persistence

### Requirement: Build-time default palette resolved through a single point
The active palette on first run SHALL resolve as the persisted user choice, else `environment.appearance.theme`, else `theme-neutral`.

#### Scenario: Environment default drives a fresh client
- **WHEN** there is no persisted choice and `environment.appearance.theme` names a valid palette
- **THEN** that palette is applied as the default

#### Scenario: Fallback when nothing is configured
- **WHEN** there is neither a persisted choice nor a valid environment default
- **THEN** `theme-neutral` is applied

### Requirement: No flash of incorrect palette on load
The resolved palette class SHALL be applied to `<body>` before first paint.

#### Scenario: Persisted palette shows on the first frame
- **WHEN** the app loads with a persisted palette different from the build default
- **THEN** the first painted frame already shows the persisted palette, with no visible flash of the default

### Requirement: Charts follow theme changes
Canvas-based charts SHALL re-render with the active theme's colors whenever the palette or the light/dark axis changes.

#### Scenario: Re-theme on palette change
- **WHEN** the palette changes while a chart is visible
- **THEN** the chart re-renders using the new palette's `--chart-*` colors

#### Scenario: Re-theme on light/dark change
- **WHEN** the light/dark axis toggles while a chart is visible
- **THEN** the chart re-renders using the theme's tokens for that mode

### Requirement: Chart series colors are token-bound and emphasis-safe
Series colors SHALL come from the active theme's `--chart-*` tokens, converted to a form ECharts can manipulate, so hovered or emphasized series never lose their color.

#### Scenario: oklch tokens survive emphasis
- **WHEN** a theme defines `--chart-*` in `oklch()` and the user hovers a series
- **THEN** the series renders its theme color in both normal and emphasized states (no transparent fill)

### Requirement: Programmatic adoption of TweakCN exports
The system SHALL provide a script that converts a raw tweakcn.com CSS export into a scoped theme block following the family convention.

#### Scenario: Export is re-scoped
- **WHEN** the adapter runs on a TweakCN export with a target theme name
- **THEN** it emits a `:root .theme-<name>` block (from the export's `:root`) and a `:root.dark .theme-<name>` block (from the export's `.dark`), with `@import`, `@custom-variant`, `@layer base`, and `@theme inline` stripped

#### Scenario: Missing dark block is reported
- **WHEN** the export has no `.dark` block
- **THEN** the adapter emits only the light scoped block and reports that no dark variant was found
