## Context

The frontend ships a single palette hardcoded as `<body class="theme-neutral">` (`index.html`); the only runtime switch is light/dark (`.dark` on `<html>`, toggled in `site-header.ts`). Color tokens are oklch custom properties defined in `frontend/src/styles.css` under `:root .theme-neutral` / `:root.dark .theme-neutral`; the Spartan preset (`@spartan-ng/brain/hlm-tailwind-preset.css`) provides only the `@theme inline` mapping `--color-*: var(--*)` (no raw values, no chart mapping). The `@aurora/components/chart` wrapper reads tokens at init and resolves oklch→rgb (zrender cannot manipulate oklch for emphasis). `environment.*.ts` carries a dead `theme: 'theme-default'` (unconsumed, matches no class).

We want a reusable family of TweakCN-style palettes with cheap addition and runtime switching, orthogonal to light/dark, propagating to charts.

## Goals / Non-Goals

**Goals:**
- A palette family where adding a theme ≈ paste one scoped CSS block + one registry line.
- Runtime per-user switching with persistence; build-time per-deployment default via `environment.appearance.theme`.
- Charts (canvas) follow theme changes (palette and light/dark).
- A programmatic adapter that converts a raw tweakcn.com export into the project convention.
- No flash of the wrong palette on load (anti-FOUC).

**Non-Goals:**
- Per-tenant runtime theming (backend-served default). Anticipated, not built — see Decisions §6.
- Changing the existing light/dark axis.
- Self-hosting web fonts (use the theme's declared fonts; mechanism in §5).

## Decisions

### 1. Model A — self-contained scoped themes (vs base + overrides)
Each palette is a complete token set: `:root .theme-<name>` (light) + `:root.dark .theme-<name>` (dark). Switching = swap the `theme-*` class on `<body>`.
- **Why:** TweakCN exports are complete token sets → adopting one is a mechanical re-scope, no delta computation. Matches the existing structure. Predictable (each theme is whole).
- **Alternative (B, base+overrides):** more DRY but forces hand-computing deltas per theme against the base — fights the export format and the "add a theme cheaply" goal. Rejected.

### 2. theme-neutral — minimal diff
Keep the current base tokens (already identical to the TweakCN neutral export); change ONLY `--chart-1..5` to the export's blue ramp (light + dark) and add `--destructive-foreground`. Lean: no shadows/spacing/tracking/serif/mono.
- **Why:** avoid churn on a known-good base; the only real new content is the blue chart palette. The earlier colorful `--chart-*` were a stopgap, not a deliberate value.

### 3. Token reading & the chart pipeline (unchanged contract)
The chart wrapper keeps reading raw `--chart-1..5` and resolving oklch→rgb. We add ONE global `@theme inline { --color-chart-1..5: var(--chart-N) }` (Spartan maps the rest) so Tailwind `*-chart-N` utilities exist; the wrapper does not depend on it.
- **Why raw read, not `--color-chart-*`:** raw `--chart-*` exists in every theme regardless of whether the `@theme` chart mapping is present → robust. Verified against both exports.

### 4. Switch mechanism — `ThemePaletteService` (@app)
`providedIn: 'root'`. Holds a `palette` signal; a `THEME_PALETTES` const registry `[{ id, label }]`; `set(id)` swaps the `theme-*` class on `<body>` (removing the others) and writes `localStorage`. Lives in `@app` (app concern).
- **Why `<body>`:** matches the existing CSS selectors (`:root .theme-X`, `:root.dark .theme-X`) where `.theme-X` is a descendant of `:root`. The class never lived on `<html>` (that's the `.dark` axis).
- **Adding a theme** = paste CSS block (via the adapter, §7) + add one `THEME_PALETTES` entry.

### 5. Default resolution + fonts
Active palette resolves through a single point: `localStorage` (user choice) → `environment.appearance.theme` (build default) → `'theme-neutral'` (fallback). Replace the dead `theme: 'theme-default'` with `appearance: { theme: '<class-id>' }`.
- **Fonts per theme:** each theme block carries its own `--font-sans`. Themes using web fonts (amber → Inter) need the font loaded. Mechanism: `<link>` tags in `index.html` for the union of fonts the bundled themes require (Google Fonts). Neutral uses system stacks (no load).
- **Trade-off:** Google Fonts is an external request (privacy/perf). Acceptable now; self-hosting is a later optimization (Non-Goal).

### 6. Anti-FOUC + per-tenant seam
A small inline script in `<head>` applies the resolved palette class to `<body>` before first paint (reads `localStorage`, else the build default) — the standard no-flash theme pattern, same approach that benefits the dark class. The service then takes over post-bootstrap for reactive changes.
- **Per-tenant (anticipated, out of scope):** a tenant-driven default would call `themePaletteService.set(tenantTheme)` from the existing `provideAuthenticatedInitializer` hook (runs on session established). `set()` already does the runtime swap, so the future layer is additive — no rearchitecture. The single resolution point in §5 is the seam.

### 7. Chart reaction — MutationObserver in the wrapper (HR-PORTS-001)
`@aurora/components/chart` observes the `class` attribute of `<html>` and `<body>` via `MutationObserver` and calls its existing `reinit()` (debounced) on change.
- **Why not inject the service:** `@aurora` must not depend on `@app` (HR-PORTS-001). A DOM-level observer is self-contained and reacts to ANY theme change (palette or dark), regardless of who triggered it. Also closes the current gap where charts don't re-theme on a dark toggle.
- **Trade-off:** `reinit()` disposes+recreates the ECharts instance; fine for the few dashboard charts. Debounce coalesces rapid class mutations.

### 8. Programmatic TweakCN→Spartan adapter
A pure transform function + thin CLI under `scripts/`, run via `pnpm` (e.g. `pnpm theme:adapt <export.css> <name>`), tested with the project's `node --test` + `tsx` runner. It parses the export's `:root{}` (→ `:root .theme-<name>`) and `.dark{}` (→ `:root.dark .theme-<name>`) token blocks, injects `color-scheme`, and drops `@import`/`@custom-variant`/`@layer base`/`@theme inline`. Emits the scoped block to stdout (and/or appends to `styles.css`).
- **Why pure transform:** trivially unit-testable; the two real exports in scratchpad become golden fixtures.
- **Scope:** the adapter emits CSS; registering in `THEME_PALETTES` stays a documented one-liner (auto-registration is a possible later nicety, not now).

## Risks / Trade-offs

- **FOUC on load** → Mitigation: inline `<head>` script applies the class pre-paint (§6); the build default in `index.html` matches `environment.appearance.theme`.
- **Google Fonts external dependency** (privacy/perf/offline) → Mitigation: acceptable now; self-host later (Non-Goal). Only load fonts the bundled themes actually declare.
- **`@theme inline` duplication** with the Spartan preset → Mitigation: add ONLY `--color-chart-1..5`; never re-declare tokens Spartan already maps.
- **Adapter brittleness** if TweakCN changes its export format → Mitigation: tolerant block parser; golden-fixture tests against the two current exports; the adapter output is reviewed before commit.
- **Chart reinit cost** on theme change → Mitigation: debounce; only a few charts; reinit is already a supported wrapper operation.
- **Existing chart unit tests** must stay green; the wrapper change adds an observer without altering the oklch→rgb path.

## Migration Plan

Additive, frontend-only, no data migration. Default stays `theme-neutral`, so existing deployments look identical until they opt into another palette. The `<body>` class moves from a hardcoded literal to the inline-script + service flow in the same step (verify no flash). Rollback = revert the change; no persisted server state involved (localStorage is per-user and self-healing via the fallback chain).

## Open Questions

- Font delivery: Google Fonts `<link>` now vs self-hosted from the start? (Leaning `<link>` now; self-host as a follow-up.)
- Adapter: emit-to-stdout only, or also auto-append to `styles.css` and/or auto-add the `THEME_PALETTES` entry? (Leaning emit + optional append; manual registry line for now.)
