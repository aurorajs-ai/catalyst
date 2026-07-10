/**
 * Icon aggregator for the workbench, following the same hand-maintained spread pattern as the
 * per-BC generated aggregators (`gap-finder-icons.providers.ts`, etc.) consumed by
 * `layout/sidebar/nav-main.ts`.
 *
 * Empty today: the workbench nav uses `lucideFlaskConical` (Backtesting), `lucideFileChartColumn`
 * (Informe, V3), and `lucideChartLine` (Evolución del ticker, V4) — ALL THREE are ALREADY registered
 * by the generated `gapFinderIcons` (backtest-run/study/market-share's own CRUD nav items use the
 * same icons) and already spread into `nav-main.ts`'s `provideIcons({...})`. Re-declaring any of
 * them here would duplicate the key across the two aggregators when both are spread together,
 * tripping TS2783 (see the existing comment in `nav-main.ts`) — verified before adding V4's icon
 * (design.md Decision 1). Future workbench views that need a NEW icon not already covered by
 * `gapFinderIcons` add it here.
 */
export const gapFinderWorkbenchIcons = {};
