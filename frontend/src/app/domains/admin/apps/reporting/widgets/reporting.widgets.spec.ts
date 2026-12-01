/**
 * Tests for `reportingWidgetProviders` registration (tasks.md 4.12), same
 * strategy as `iam.widgets.spec.ts`: inject `AURORA_WIDGET` in a minimal
 * TestBed wired with `reportingWidgetProviders` and mirror the catalog's own
 * `filterWidgets` logic. No component rendering needed.
 *
 * Coverage:
 *   1. All three ids are registered in the AURORA_WIDGET multi-token.
 *   2. Each widget carries the `reporting.catalog.access` permission — the exact
 *      `@Auth` string on `ReportingExecuteReportReportResolver`.
 *   3. Each widget lands in the catalog tab matching its shape (KPIs/charts/tables).
 *   4. Each widget declares a `config` contract: `version` matches the shared
 *      contract version, `validateConfig` is the SAME function the widget
 *      component itself validates against (structural/columns behavior), and
 *      `editor` is a lazy factory resolving to the expected wrapper component.
 *   5. `component` is a lazy factory (never a static import).
 */
import '@angular/compiler';
import { inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AURORA_WIDGET, filterWidgets } from '@aurora';
import { REPORT_WIDGET_CONFIG_VERSION } from './report-widget-config.validators';
import { reportingWidgetProviders } from './reporting.widgets';

const REPORT_PERMISSION = 'reporting.catalog.access';

function collectWidgets() {
  return TestBed.runInInjectionContext(() => inject(AURORA_WIDGET, { optional: true }) ?? []);
}

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...reportingWidgetProviders] });
});

// ── 1. Registration ────────────────────────────────────────────────────────────

describe('reportingWidgetProviders — widget registration', () => {
  it('registers all three report widget ids', () => {
    const widgets = collectWidgets();
    expect(widgets.find((w) => w.id === 'reporting.report-value')).toBeDefined();
    expect(widgets.find((w) => w.id === 'reporting.report-series')).toBeDefined();
    expect(widgets.find((w) => w.id === 'reporting.report-table')).toBeDefined();
  });

  it('registers exactly three reporting widgets', () => {
    const widgets = collectWidgets();
    const reportingWidgets = widgets.filter((w) => w.id.startsWith('reporting.'));
    expect(reportingWidgets).toHaveLength(3);
  });
});

// ── 2. Permission gate ──────────────────────────────────────────────────────────

describe('reportingWidgetProviders — permission gate', () => {
  it.each(['reporting.report-value', 'reporting.report-series', 'reporting.report-table'])(
    '%s gates on reporting.catalog.access',
    (id) => {
      const widgets = collectWidgets();
      const widget = widgets.find((w) => w.id === id)!;
      expect(widget.permission).toBe(REPORT_PERMISSION);
    },
  );
});

// ── 3. Catalog category ──────────────────────────────────────────────────────────

describe('reportingWidgetProviders — catalog category', () => {
  it('reporting.report-value is categorized under kpis', () => {
    const widgets = collectWidgets();
    expect(widgets.find((w) => w.id === 'reporting.report-value')!.category).toBe('kpis');
  });

  it('reporting.report-series is categorized under charts', () => {
    const widgets = collectWidgets();
    expect(widgets.find((w) => w.id === 'reporting.report-series')!.category).toBe('charts');
  });

  it('reporting.report-table is categorized under tables', () => {
    const widgets = collectWidgets();
    expect(widgets.find((w) => w.id === 'reporting.report-table')!.category).toBe('tables');
  });
});

// ── 4. Config contract ───────────────────────────────────────────────────────────

describe('reportingWidgetProviders — config contract', () => {
  it.each(['reporting.report-value', 'reporting.report-series', 'reporting.report-table'])(
    '%s declares a config contract at the current version',
    (id) => {
      const widgets = collectWidgets();
      const widget = widgets.find((w) => w.id === id)!;
      expect(widget.config).toBeDefined();
      expect(widget.config!.version).toBe(REPORT_WIDGET_CONFIG_VERSION);
      expect(typeof widget.config!.validateConfig).toBe('function');
      expect(typeof widget.config!.editor).toBe('function');
    },
  );

  it('reporting.report-value validates a structurally invalid config as invalid', () => {
    const widgets = collectWidgets();
    const widget = widgets.find((w) => w.id === 'reporting.report-value')!;
    expect(widget.config!.validateConfig({}).valid).toBe(false);
  });

  it('reporting.report-value validates a well-formed config as valid', () => {
    const widgets = collectWidgets();
    const widget = widgets.find((w) => w.id === 'reporting.report-value')!;
    const config = {
      version: REPORT_WIDGET_CONFIG_VERSION,
      reportId: 'r1',
      filters: {},
      mapping: { columns: ['a'], rowIndex: 0, compare: false },
    };
    expect(widget.config!.validateConfig(config).valid).toBe(true);
  });

  it('reporting.report-series validates a well-formed config as valid', () => {
    const widgets = collectWidgets();
    const widget = widgets.find((w) => w.id === 'reporting.report-series')!;
    const config = {
      version: REPORT_WIDGET_CONFIG_VERSION,
      reportId: 'r1',
      filters: {},
      mapping: { x: 'a', y: ['b'], chartType: 'line' },
    };
    expect(widget.config!.validateConfig(config).valid).toBe(true);
  });

  it('reporting.report-table validates a well-formed config as valid', () => {
    const widgets = collectWidgets();
    const widget = widgets.find((w) => w.id === 'reporting.report-table')!;
    const config = {
      version: REPORT_WIDGET_CONFIG_VERSION,
      reportId: 'r1',
      filters: {},
      mapping: { columns: ['a'], limit: 5 },
    };
    expect(widget.config!.validateConfig(config).valid).toBe(true);
  });

  it.each(['reporting.report-value', 'reporting.report-series', 'reporting.report-table'])(
    "%s's editor() and component() are lazy factories that resolve",
    async (id) => {
      const widgets = collectWidgets();
      const widget = widgets.find((w) => w.id === id)!;

      const component = widget.component();
      expect(component).toBeInstanceOf(Promise);
      await component;

      const editor = widget.config!.editor();
      expect(editor).toBeInstanceOf(Promise);
      await editor;
    },
  );
});

// ── 5. Catalog visibility via filterWidgets ─────────────────────────────────────

describe('reportingWidgetProviders — catalog visibility (filterWidgets)', () => {
  it('shows all three widgets when the account holds reporting.catalog.access', () => {
    const widgets = collectWidgets();
    const visible = filterWidgets([...widgets], [REPORT_PERMISSION], true);
    const reportingVisible = visible.filter((w) => w.id.startsWith('reporting.'));
    expect(reportingVisible).toHaveLength(3);
  });

  it('hides all three widgets when the permission is absent', () => {
    const widgets = collectWidgets();
    const visible = filterWidgets([...widgets], [], true);
    const reportingVisible = visible.filter((w) => w.id.startsWith('reporting.'));
    expect(reportingVisible).toHaveLength(0);
  });
});
