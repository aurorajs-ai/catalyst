/**
 * IAM bounded-context widget registry.
 *
 * Each widget is registered with `provideWidget(...)` (D3 — multi-token spread
 * pattern, calquing `provideAuthenticatedInitializer`). Spread this constant
 * alongside the other IAM providers — it follows the same aggregation pattern
 * as `iamIcons` in `nav-main.ts`.
 *
 * Widgets declared here:
 *   - `iam.accounts.stat`  — stat-tile: total active accounts (RefreshableWidget)
 *   - `iam.accounts.chart` — pie chart: account distribution by type
 *
 * Icons are SVGs served from a CDN (Iconify) via `iconUrl`, NOT `@ng-icons` imports —
 * the catalog renders them with an `<img>`, so a BC adds widgets without registering
 * icon symbols. A `?color=` keeps each glyph visible on both light and dark surfaces.
 *
 * Permission gate: both widgets use `iam.account.get` — the exact @Auth string
 * declared on IamPaginateAccountsResolver and IamGetAccountsResolver. This ensures
 * that widget visibility always coincides with data-access permission, so an account
 * can never see a widget whose underlying query would return 403.
 */
import { provideWidget, WIDGET_CATEGORY } from '@aurora';

export const iamWidgetProviders = [
  provideWidget({
    id: 'iam.accounts.stat',
    translation: 'dashboard.widgets.iam.ActiveAccountsStat',
    description: 'dashboard.widgets.iam.ActiveAccountsStatDescription',
    iconUrl: 'https://api.iconify.design/lucide/users.svg?color=%236366f1',
    permission: 'iam.account.get',
    category: WIDGET_CATEGORY.KPIS,
    component: () => import('./iam-active-accounts-stat.widget').then((m) => m.default),
    span: {
      minCols: 3,
      maxCols: 6,
      minRows: 2,
      maxRows: 4,
      defaultCols: 3,
      defaultRows: 2,
    },
  }),
  provideWidget({
    id: 'iam.accounts.chart',
    translation: 'dashboard.widgets.iam.AccountsByTypeChart',
    description: 'dashboard.widgets.iam.AccountsByTypeChartDescription',
    iconUrl: 'https://api.iconify.design/lucide/chart-pie.svg?color=%238b5cf6',
    permission: 'iam.account.get',
    category: WIDGET_CATEGORY.CHARTS,
    component: () => import('./iam-accounts-by-type-chart.widget').then((m) => m.default),
    span: {
      minCols: 4,
      maxCols: 12,
      minRows: 4,
      maxRows: 8,
      defaultCols: 6,
      defaultRows: 5,
    },
  }),
];
