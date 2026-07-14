/**
 * Icon aggregator for the workbench, following the same hand-maintained spread pattern as the
 * per-BC generated aggregators (`gap-finder-icons.providers.ts`, etc.) consumed by
 * `layout/sidebar/nav-main.ts`.
 *
 * The workbench nav uses `lucideFlaskConical` (Backtesting), `lucideFileChartColumn` (Informe, V3),
 * `lucideChartLine` (Evolución del ticker, V4) — ALL THREE already registered by the generated
 * `gapFinderIcons` (backtest-run/study/market-share's own CRUD nav items use the same icons) — and
 * four NEW icons with no prior registration anywhere in `gapFinderIcons`, hence declared HERE
 * (verified via grep before adding — see the TS2783 duplicate-key note this file's history already
 * documents for V4's icon): `lucideRocket` (Lanzar estudio, V2, add-gap-finder-study-pipeline),
 * `lucideInbox` (Bandeja de triaje, V1, add-gap-finder-triage-view), `lucideListChecks`
 * (Decisiones y watchlist, V5, add-gap-finder-decisions-watchlist) and `lucideTelescope`
 * (Post-mortem, V6, add-gap-finder-postmortem-review).
 */
import { lucideInbox, lucideListChecks, lucideRocket, lucideTelescope } from '@ng-icons/lucide';

export const gapFinderWorkbenchIcons = {
  lucideInbox,
  lucideListChecks,
  lucideRocket,
  lucideTelescope,
};
