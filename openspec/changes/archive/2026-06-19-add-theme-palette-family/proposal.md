## Why

Today the frontend has a single hardcoded palette (`<body class="theme-neutral">` in `index.html`) and the only runtime switch is light/dark. We want to ship multiple TweakCN-style palettes (`theme-neutral`, `theme-amber-minimal`, and more over time) and let users switch between them at runtime, with adding a new palette being as cheap as pasting one CSS block and one registry entry. Colors must stay token-bound (each palette defines its own `--*` tokens) so the whole UI — including ECharts charts — follows the active theme without duplicating the source of truth.

## What Changes

- Restructure `frontend/src/styles.css` into a **self-contained scoped theme family** (Model A): each palette is `:root .theme-<name>` (light) + `:root.dark .theme-<name>` (dark). Adopting a TweakCN export = transform its `:root{}`/`.dark{}` selectors and drop the redundant `@import`/`@custom-variant`/`@layer base`/`@theme inline`.
- `theme-neutral`: **minimal diff** — keep the existing base tokens (already identical to the TweakCN neutral export), change ONLY `--chart-1..5` to the export's **blue** ramp (light + dark), and add `--destructive-foreground`. Lean: no shadows/spacing/tracking/serif/mono.
- `theme-amber-minimal`: new self-contained scoped block from the export (amber UI + amber chart ramp + its own `--font-sans: Inter`).
- **Per-theme fonts**: honor the font declared by each theme. `theme-amber-minimal` uses Inter (a Google Font) → load the fonts the active family requires; `theme-neutral` keeps the system stack (no load).
- Add a single global `@theme inline` mapping for `--color-chart-1..5` (Spartan's preset already maps every other `--color-*`). Optional for Tailwind utilities; the chart wrapper reads raw `--chart-*` and does not depend on it.
- New `ThemePaletteService` (Angular, `providedIn: 'root'`): a `palette` signal, a `THEME_PALETTES` registry (`{ id, label }`), `set(id)` that swaps the `theme-*` class on `<body>` and persists to `localStorage`, and init that resolves the active palette as `localStorage` (per-user runtime choice) → `environment.appearance.theme` (per-build default) → `'theme-neutral'` (fallback), behind a single resolution point.
- **Drive the per-build default palette from `environment.appearance.theme`** (Angular environments are build-time): replace the dead `theme: 'theme-default'` with a nested `appearance: { theme: '<real-class-id>' }` and consume it as the default in the service. Changing a deployment's default theme = editing one environment variable.
- Anti-FOUC: apply the resolved palette class as early as possible (inline `<head>` script reading `localStorage`/build default before first paint), so there is no flash on load.
- **Programmatic TweakCN→Spartan adapter**: a script (invocable via `pnpm`) that takes a raw tweakcn.com CSS export + a theme name and emits the scoped theme block in this project's convention (`:root .theme-<name>` / `:root.dark .theme-<name>`), stripping the redundant `@import`/`@custom-variant`/`@layer base`/`@theme inline`. Makes adding a palette a one-command operation; the transform is pure → unit-testable.
- Extend the header "Theme" control (`site-header.ts`) with a palette selector that iterates `THEME_PALETTES`, **orthogonal** to the existing light/dark switch (untouched).
- `@aurora/components/chart` wrapper reacts to theme changes by calling its existing `reinit()` via a `MutationObserver` on the `class` attribute of `<html>` and `<body>`. Self-contained (no `@aurora`→`@app` dependency). This also closes the current gap where charts do not re-theme on a light/dark toggle.
## Capabilities

### New Capabilities
- `theme-palettes`: a switchable family of token-bound UI palettes (light/dark orthogonal), with a convention for adding TweakCN exports, a programmatic adapter that converts a TweakCN export into that convention, an environment-driven per-build default plus runtime switching + persistence, and propagation of theme changes to canvas-based charts.

### Modified Capabilities
<!-- None: there is no existing theme/palette spec to modify. -->

## Business rules affected

None. This change is frontend theming/UI infrastructure; it touches no bounded-context domain logic or aggregate.

## Harness rules applicable

- **HR-PORTS-001** — COMPLY. The chart's reaction to theme changes is self-contained in `@aurora/components/chart` via a `MutationObserver`; `@aurora` does not import anything from `@app`.
- **HR-BARRELS-001 / HR-BARRELS-002** — COMPLY. New imports use public barrels; no new deep-path imports are introduced in `@aurora`.
- **HR-MODES-001** — COMPLY. This is Framework-mode work (reusable theming infrastructure consumed by the app later).
- **HR-CODEGEN-001** — COMPLY. The touched files (`styles.css`, `site-header.ts`, the new service, `environment.*.ts`) are hand-written/scaffold, not `@aurora-catalyst-generated`; no generated artifact is shadow-edited.

## Impact

- **Frontend code**: `frontend/src/styles.css` (theme family), `frontend/src/index.html` (initial body class handled by the service), new `ThemePaletteService` + `THEME_PALETTES` registry, `frontend/src/app/domains/admin/layout/site-header.ts` (palette selector UI), `frontend/src/@aurora/components/chart/chart.component.ts` (reinit-on-theme-change), `frontend/src/environments/environment*.ts` (fix `theme` value and consume it as the per-build default).
- **Tooling**: new script (invocable via `pnpm`) that adapts a tweakcn.com CSS export into a scoped theme block; unit-tested with the project's `node --test` + `tsx` runner.
- **Dependencies**: Google Fonts loading for palettes that declare web fonts (e.g. Inter for amber).
- **Existing behavior**: light/dark switch unchanged; existing chart unit tests must stay green; charts now correctly re-theme on palette and light/dark changes.
- **No backend, API, or schema impact.**

## Out of scope (anticipated)

- **Per-tenant runtime theming** (one deployment, palette chosen by the logged-in tenant). Known future direction, not a priority now. The architecture anticipates it: the default-palette resolution sits behind a single point, and a tenant-driven default would be applied at runtime by calling `themePaletteService.set(tenantTheme)` from the existing `provideAuthenticatedInitializer` hook (runs on session established) — no rearchitecture required. Building the backend-served config + tenant theme model is explicitly out of scope here.
