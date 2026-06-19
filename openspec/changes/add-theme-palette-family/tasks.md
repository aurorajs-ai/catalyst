## 1. Theme CSS family — neutral baseline

- [x] 1.1 In `frontend/src/styles.css`, update `theme-neutral`: keep all existing base tokens, replace `--chart-1..5` (light + dark) with the blue ramp from `scratchpad/theme-neutral.tweakcn.css`, and add `--destructive-foreground` (light + dark). No shadows/spacing/tracking/serif/mono (lean).
- [x] 1.2 Add a single `@theme inline { --color-chart-1: var(--chart-1); … --color-chart-5: var(--chart-5); }` block (only the chart mappings; Spartan maps the rest). Verify no duplication with the Spartan preset.
- [x] 1.3 `pnpm --filter aurora-front build` compiles; visually confirm neutral charts now render blue.

## 2. TweakCN → Spartan adapter (TDD)

- [x] 2.1 Write a FAILING test (node --test + tsx) for a pure `adaptTweakcnExport(css, name)` transform: golden fixtures = the two scratchpad exports → expected `:root .theme-<name>` + `:root.dark .theme-<name>` blocks, with `@import`/`@custom-variant`/`@layer base`/`@theme inline` stripped and `color-scheme` injected.
- [x] 2.2 Add a FAILING test for the edge case: export without a `.dark` block emits only the light scoped block and reports it.
- [x] 2.3 Implement the transform until green. Add a thin CLI entrypoint + `pnpm theme:adapt` script (guarded entrypoint per the tooling convention).
- [x] 2.4 Run the adapter on `theme-amber-minimal.tweakcn.css` (name `theme-amber-minimal`) and append the generated block to `styles.css`. Confirm amber tokens (incl. amber `--chart-*`) present in light + dark.

## 3. ThemePaletteService + registry + environment (TDD)

- [x] 3.1 Replace dead `theme: 'theme-default'` in all 5 `environment*.ts` with `appearance: { theme: 'theme-neutral' }`; type the config.
- [x] 3.2 Write FAILING tests for `ThemePaletteService`: `set(id)` swaps the `theme-*` class on `<body>` (removes the others) and writes `localStorage`; init resolves `localStorage` → `environment.appearance.theme` → `'theme-neutral'`; invalid persisted id falls back.
- [x] 3.3 Implement the service (`providedIn: 'root'`, `palette` signal, `set()`), the `THEME_PALETTES` registry (`theme-neutral`, `theme-amber-minimal`), until green.

## 4. Anti-FOUC + body-class handoff

- [x] 4.1 Add an inline `<head>` script in `index.html` that resolves and applies the `theme-*` class to `<body>` before first paint (localStorage → build default). Remove reliance on the hardcoded `class="theme-neutral"` literal (or keep it only as the SSR/no-JS fallback).
- [x] 4.2 Verify in the browser: loading with a persisted non-default palette shows it on the first frame (no flash).

## 5. Header palette selector UI

- [x] 5.1 Extend the "Theme" control in `site-header.ts` with a palette section that iterates `THEME_PALETTES` and calls `ThemePaletteService.set()`; mark the active one. Keep the existing light/dark section untouched and orthogonal. Follow frontend Angular conventions (signals, `inject()`, native control flow, `class` bindings).

## 6. Chart re-theme on theme change

- [x] 6.1 Add a test asserting the chart wrapper calls `reinit()` when the `class` attribute of `<html>`/`<body>` changes (mock MutationObserver or trigger a class change).
- [x] 6.2 Implement a debounced `MutationObserver` in `@aurora/components/chart/chart.component.ts` watching `class` on `<html>` and `<body>`, calling the existing `reinit()`. Self-contained — no `@app` import (HR-PORTS-001). Disconnect on destroy.
- [x] 6.3 Keep existing `chart.component.spec.ts` green.

## 7. Fonts

- [x] 7.1 Load the web fonts the bundled themes declare (Inter for `theme-amber-minimal`) via `<link>` in `index.html`. Neutral keeps system stacks (no load). Confirm amber renders Inter and there's no layout shift.

## 8. Verification & gates

- [x] 8.1 `pnpm --filter aurora-front build` clean; all touched unit tests green (service, adapter, chart).
- [x] 8.2 Browser visual: switch palette (neutral ↔ amber) and toggle light/dark — UI and donut follow the active theme; hover keeps chart colors; no flash on reload.
- [x] 8.3 `/code-review` in fresh context (Medium / framework-core); fix confirmed findings, verifying test quality (would each new test fail if the logic broke?).
