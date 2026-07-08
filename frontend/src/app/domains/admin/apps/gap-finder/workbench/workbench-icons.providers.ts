/**
 * Icon aggregator for the workbench, following the same hand-maintained spread pattern as the
 * per-BC generated aggregators (`gap-finder-icons.providers.ts`, etc.) consumed by
 * `layout/sidebar/nav-main.ts`.
 *
 * Empty today: the workbench nav uses `lucideFlaskConical` (Backtesting) and
 * `lucideFileChartColumn` (Informe, V3) — BOTH are ALREADY registered by the generated
 * `gapFinderIcons` (backtest-run's CRUD nav item and study's CRUD nav item use the same icons) and
 * already spread into `nav-main.ts`'s `provideIcons({...})`. Re-declaring either here would
 * duplicate the key across the two aggregators when both are spread together, tripping TS2783 (see
 * the existing comment in `nav-main.ts`). Future workbench views (V1-V8) that need a NEW icon not
 * already covered by `gapFinderIcons` add it here.
 */
export const gapFinderWorkbenchIcons = {};
