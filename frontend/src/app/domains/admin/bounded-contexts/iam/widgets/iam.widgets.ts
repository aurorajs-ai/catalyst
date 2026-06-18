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
 * Permission gate: both widgets use `iam.account.get` — the exact @Auth string
 * declared on IamPaginateAccountsResolver and IamGetAccountsResolver. This ensures
 * that widget visibility always coincides with data-access permission, so an account
 * can never see a widget whose underlying query would return 403.
 *
 * NOTE: The previous value 'iam.account.get.items' did NOT match any resolver @Auth
 * declaration. Using it meant the widgets were never visible to any real account
 * (W1-B fix — judgment-day finding).
 */
import { provideWidget, WIDGET_CATEGORY } from '@aurora';
import { provideIcons } from '@ng-icons/core';
import { lucideChartPie, lucideUsers } from '@ng-icons/lucide';

export const iamWidgetProviders = [
  provideWidget({
    id: 'iam.accounts.stat',
    translation: 'dashboard.widgets.iam.ActiveAccountsStat',
    icon: 'lucideUsers',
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
    icon: 'lucideChartPie',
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
  // Widget icons must be registered where the catalog renders them (app root, via the
  // aurora.provider.ts spread) — not only in the sidebar. Keeping them in this same
  // self-contained provider array means a BC ships everything its widgets need at once.
  provideIcons({ lucideChartPie, lucideUsers }),
];
