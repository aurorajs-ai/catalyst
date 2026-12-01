/**
 * Reporting bounded-context widget registry (design D6, tasks.md 4.12).
 *
 * Registers the three bespoke report widgets (Value, Series, Table — built in
 * group 4) via `provideWidget(...)`, following the `<bc>/widgets/<bc>.widgets.ts`
 * convention used by `iam.widgets.ts`/`o-auth.widgets.ts`. Spread
 * `reportingWidgetProviders` in `aurora-widget.providers.ts` — the single
 * composition root that fans widget providers in across every BC.
 *
 * Widgets declared here:
 *   - `reporting.report-value`  — one row of a report, KPI tile (RefreshableWidget)
 *   - `reporting.report-series` — line/bar chart over a report's rows
 *   - `reporting.report-table`  — top-N rows of a report, chosen columns only
 *
 * Each declares a `config` contract (design D3): the shared
 * `REPORT_WIDGET_CONFIG_VERSION`, its own `validate*WidgetConfig` (group 3 —
 * the SAME function the widget component itself narrows its input with, so
 * the catalog's editor and the mounted widget can never disagree on what is
 * valid), and a lazy `editor` resolving to its per-kind wrapper over the
 * shared `ReportWidgetConfigEditorComponent` (group 4.2/4.3).
 *
 * Icons are Iconify CDN SVGs (`iconUrl`), never `@ng-icons` imports — same
 * convention as every other BC's widget registry, keeping widgets zero-JS
 * until their `component`/`editor` factory actually resolves.
 *
 * Permission gate: `reporting.catalog.access` — the exact `@Auth` string every
 * report widget's execution goes through (`ReportingExecuteReportReportResolver`),
 * so a widget is never visible to a session whose own execution would 403.
 */
import { provideWidget, WIDGET_CATEGORY } from '@aurora/modules/widget';
import {
  REPORT_WIDGET_CONFIG_VERSION,
  validateSeriesWidgetConfig,
  validateTableWidgetConfig,
  validateValueWidgetConfig,
} from './report-widget-config.validators';

const REPORT_PERMISSION = 'reporting.catalog.access';

export const reportingWidgetProviders = [
  provideWidget({
    id: 'reporting.report-value',
    translation: 'dashboard.widgets.reporting.ReportValue',
    description: 'dashboard.widgets.reporting.ReportValueDescription',
    iconUrl: 'https://api.iconify.design/lucide/gauge.svg?color=%230ea5e9',
    permission: REPORT_PERMISSION,
    category: WIDGET_CATEGORY.KPIS,
    span: {
      minCols: 2,
      maxCols: 6,
      minRows: 1,
      maxRows: 3,
      defaultCols: 3,
      defaultRows: 2,
    },
    component: () =>
      import('./value-report-widget.component').then((m) => m.ValueReportWidgetComponent),
    config: {
      version: REPORT_WIDGET_CONFIG_VERSION,
      validateConfig: validateValueWidgetConfig,
      editor: () =>
        import('./value-report-widget-editor.component').then(
          (m) => m.ValueReportWidgetEditorComponent,
        ),
    },
  }),
  provideWidget({
    id: 'reporting.report-series',
    translation: 'dashboard.widgets.reporting.ReportSeries',
    description: 'dashboard.widgets.reporting.ReportSeriesDescription',
    iconUrl: 'https://api.iconify.design/lucide/chart-line.svg?color=%2310b981',
    permission: REPORT_PERMISSION,
    category: WIDGET_CATEGORY.CHARTS,
    span: {
      minCols: 4,
      maxCols: 12,
      minRows: 4,
      maxRows: 8,
      defaultCols: 6,
      defaultRows: 5,
    },
    component: () =>
      import('./series-report-widget.component').then((m) => m.SeriesReportWidgetComponent),
    config: {
      version: REPORT_WIDGET_CONFIG_VERSION,
      validateConfig: validateSeriesWidgetConfig,
      editor: () =>
        import('./series-report-widget-editor.component').then(
          (m) => m.SeriesReportWidgetEditorComponent,
        ),
    },
  }),
  provideWidget({
    id: 'reporting.report-table',
    translation: 'dashboard.widgets.reporting.ReportTable',
    description: 'dashboard.widgets.reporting.ReportTableDescription',
    iconUrl: 'https://api.iconify.design/lucide/table.svg?color=%23f59e0b',
    permission: REPORT_PERMISSION,
    category: WIDGET_CATEGORY.TABLES,
    span: {
      minCols: 4,
      maxCols: 12,
      minRows: 4,
      maxRows: 8,
      defaultCols: 8,
      defaultRows: 5,
    },
    component: () =>
      import('./table-report-widget.component').then((m) => m.TableReportWidgetComponent),
    config: {
      version: REPORT_WIDGET_CONFIG_VERSION,
      validateConfig: validateTableWidgetConfig,
      editor: () =>
        import('./table-report-widget-editor.component').then(
          (m) => m.TableReportWidgetEditorComponent,
        ),
    },
  }),
];
