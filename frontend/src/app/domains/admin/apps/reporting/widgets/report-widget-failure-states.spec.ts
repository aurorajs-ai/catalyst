/**
 * TDD spec for the shared failure states across the three report widgets
 * (tasks.md 4.10, design D9, spec: "An invalid configuration renders no data",
 * "Execution failures are shown, never hidden", "A report widget links to the
 * report in the catalog").
 *
 * Same Apollo-mock escape hatch as the sibling widget specs (vitest refuses
 * `vi.mock` on the relative sub-barrel import that reaches `makeExecuteReportFn`).
 * `CombinedGraphQLErrors` instances are constructed for REAL (not a look-alike
 * plain object) so `classifyReportExecutionError`'s `CombinedGraphQLErrors.is`
 * check exercises the actual Apollo Client branch, not a stand-in.
 *
 * Every assertion fails if the corresponding logic regresses:
 *   - a structurally invalid configuration shows "out of date" and NEVER calls
 *     `mutate` (no execution);
 *   - a column no longer present/right-roled AFTER a successful execution also
 *     shows "out of date", with no data rendered;
 *   - a not-found (404) execution rejection shows "report unavailable";
 *   - a forbidden (403) execution rejection shows "not allowed";
 *   - the too-large sentinel shows "result too large";
 *   - ANY other rejection — including one with no `originalError` extension at
 *     all, the untyped shape a selection-validation rejection has on the wire —
 *     shows the GENERIC error state (message text is never matched);
 *   - render and refresh never call the catalog fetcher's own Apollo method
 *     (`query`, vs. `makeExecuteReportFn`'s `mutate`);
 *   - the "Reconfigure" button (out-of-date state only) invokes the `reconfigure`
 *     input;
 *   - the catalog link targets `/reporting` with `reportId` as its ONLY query
 *     param, regardless of the widget's mapping/filters.
 */
import '@angular/compiler';

import type { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import type { RefreshableWidget } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { SeriesReportWidgetComponent } from './series-report-widget.component';
import { TableReportWidgetComponent } from './table-report-widget.component';
import { ValueReportWidgetComponent } from './value-report-widget.component';

// ── echarts/core mock (absolute import — vi.mock is supported here) ─────────
// The Series widget's 'data' state mounts the real `AuroraChart`; several
// scenarios below reach that state for ALL three widgets (the harness loop is
// generic), so echarts is stubbed the same way `series-report-widget.component
// .spec.ts` does it — otherwise JSDOM has no canvas for the real chart lib.

function makeChartInstanceMock() {
  return { dispose: vi.fn(), resize: vi.fn(), setOption: vi.fn(), on: vi.fn(), off: vi.fn() };
}
const chartInstanceMock = makeChartInstanceMock();

vi.mock('echarts/core', () => ({
  init: vi.fn(() => chartInstanceMock),
  use: vi.fn(),
}));
vi.mock('echarts/charts', () => ({ BarChart: {}, LineChart: {}, PieChart: {}, ScatterChart: {} }));
vi.mock('echarts/components', () => ({
  DataZoomComponent: {},
  GridComponent: {},
  LegendComponent: {},
  TitleComponent: {},
  TooltipComponent: {},
}));
vi.mock('echarts/renderers', () => ({ CanvasRenderer: {} }));

class NoopResizeObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}
globalThis.ResizeObserver = NoopResizeObserver as unknown as typeof ResizeObserver;

// ── Shared fixtures ───────────────────────────────────────────────────────────

/** A real `CombinedGraphQLErrors`, carrying a typed `originalError.statusCode`. */
function typedGraphQlError(statusCode: number): CombinedGraphQLErrors {
  return new CombinedGraphQLErrors({
    data: null,
    errors: [{ message: 'boom', extensions: { originalError: { statusCode } } }],
  });
}

/**
 * The wire shape a `SelectionValidationError` (BR-REPORT-006, extends plain
 * `Error`) actually has: a `CombinedGraphQLErrors` with NO `originalError`
 * extension at all (D9 "Alternatives rejected") — proves the classifier does
 * not fall back to matching message text.
 */
function untypedGraphQlError(): CombinedGraphQLErrors {
  return new CombinedGraphQLErrors({
    data: null,
    errors: [{ message: '[ReportEngine] Cube "x": dimension field "y" is not in the whitelist.' }],
  });
}

const TOO_LARGE_RESULT = { tooLarge: true };

function translocoImports() {
  return [
    TranslocoTestingModule.forRoot({
      langs: { en: { reporting: {} } },
      translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
    }),
  ];
}

// ── Per-widget harness ────────────────────────────────────────────────────────

interface Harness {
  name: string;
  Component: Type<unknown>;
  validConfig: unknown;
  /** Same reportId/filters/mapping shape, but a `version` no contract accepts. */
  staleConfig: unknown;
  validRawResult: unknown;
  /** A successful execution result missing/mis-roling a column the mapping needs. */
  brokenColumnsRawResult: unknown;
  /** `data-testid` rendered only in the widget's own populated/data state. */
  dataTestId: string;
}

const valueHarness: Harness = {
  name: 'ValueReportWidgetComponent',
  Component: ValueReportWidgetComponent,
  validConfig: {
    version: 1,
    reportId: 'r1',
    filters: {},
    mapping: { columns: ['customer', 'billed'], rowIndex: 0, compare: false },
  },
  staleConfig: {
    version: 2,
    reportId: 'r1',
    filters: {},
    mapping: { columns: ['customer', 'billed'], rowIndex: 0, compare: false },
  },
  validRawResult: {
    tooLarge: null,
    columns: [
      { key: 'customer', label: 'Customer', type: 'dimension', unit: null },
      { key: 'billed', label: 'Billed', type: 'measure', unit: null },
    ],
    rows: [['Acme', 120]],
    meta: { total: null, mode: 'client' },
  },
  brokenColumnsRawResult: {
    tooLarge: null,
    columns: [{ key: 'customer', label: 'Customer', type: 'dimension', unit: null }],
    rows: [['Acme']],
    meta: { total: null, mode: 'client' },
  },
  dataTestId: 'value-cell',
};

const seriesHarness: Harness = {
  name: 'SeriesReportWidgetComponent',
  Component: SeriesReportWidgetComponent,
  validConfig: {
    version: 1,
    reportId: 'r1',
    filters: {},
    mapping: { x: 'month', y: ['billed'], chartType: 'line' },
  },
  staleConfig: {
    version: 2,
    reportId: 'r1',
    filters: {},
    mapping: { x: 'month', y: ['billed'], chartType: 'line' },
  },
  validRawResult: {
    tooLarge: null,
    columns: [
      { key: 'month', label: 'Month', type: 'dimension', unit: null },
      { key: 'billed', label: 'Billed', type: 'measure', unit: null },
    ],
    rows: [
      ['Jan', 100],
      ['Feb', 200],
    ],
    meta: { total: null, mode: 'client' },
  },
  brokenColumnsRawResult: {
    tooLarge: null,
    columns: [{ key: 'month', label: 'Month', type: 'dimension', unit: null }],
    rows: [['Jan'], ['Feb']],
    meta: { total: null, mode: 'client' },
  },
  dataTestId: 'chart-data',
};

const tableHarness: Harness = {
  name: 'TableReportWidgetComponent',
  Component: TableReportWidgetComponent,
  validConfig: {
    version: 1,
    reportId: 'r1',
    filters: {},
    mapping: { columns: ['customer', 'billed'], limit: 5 },
  },
  staleConfig: {
    version: 2,
    reportId: 'r1',
    filters: {},
    mapping: { columns: ['customer', 'billed'], limit: 5 },
  },
  validRawResult: {
    tooLarge: null,
    columns: [
      { key: 'customer', label: 'Customer', type: 'dimension', unit: null },
      { key: 'billed', label: 'Billed', type: 'measure', unit: null },
    ],
    rows: [['Acme', 120]],
    meta: { total: null, mode: 'client' },
  },
  brokenColumnsRawResult: {
    tooLarge: null,
    columns: [{ key: 'customer', label: 'Customer', type: 'dimension', unit: null }],
    rows: [['Acme']],
    meta: { total: null, mode: 'client' },
  },
  dataTestId: 'au-data-table',
};

// ── Test harness plumbing ─────────────────────────────────────────────────────

interface ApolloMock {
  mutate: ReturnType<typeof vi.fn>;
  query: ReturnType<typeof vi.fn>;
}

function makeApolloMock(...outcomes: Array<{ data?: unknown; error?: unknown }>): ApolloMock {
  const mutate = vi.fn();
  for (const outcome of outcomes) {
    if (outcome.error !== undefined) {
      mutate.mockImplementationOnce(() => throwError(() => outcome.error));
    } else {
      mutate.mockImplementationOnce(() =>
        of({ data: { reportingExecuteReportReport: outcome.data } }),
      );
    }
  }
  return { mutate, query: vi.fn() };
}

function setup(
  Component: Type<unknown>,
  config: unknown,
  apolloMock: ApolloMock,
): ComponentFixture<unknown> {
  TestBed.configureTestingModule({
    imports: [Component, ...translocoImports()],
    providers: [provideRouter([]), { provide: Apollo, useValue: apolloMock }],
  });
  const fixture = TestBed.createComponent(Component);
  TestBed.runInInjectionContext(() => {
    fixture.componentRef.setInput('config', config);
  });
  return fixture;
}

// ── Shared scenarios, run once per widget ─────────────────────────────────────

for (const h of [valueHarness, seriesHarness, tableHarness]) {
  describe(`${h.name} — shared failure states (4.10)`, () => {
    it('shows "out of date" and never executes when the config is structurally invalid', () => {
      const apolloMock = makeApolloMock();
      const fixture = setup(h.Component, h.staleConfig, apolloMock);
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('[data-testid="out-of-date-state"]')).not.toBeNull();
      expect(apolloMock.mutate).not.toHaveBeenCalled();
    });

    it('shows "out of date" and no data when a mapped column is missing after execution', () => {
      const apolloMock = makeApolloMock({ data: h.brokenColumnsRawResult });
      const fixture = setup(h.Component, h.validConfig, apolloMock);
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('[data-testid="out-of-date-state"]')).not.toBeNull();
      expect(el.querySelector(`[data-testid="${h.dataTestId}"]`)).toBeNull();
    });

    it('shows "report unavailable" on a not-found (404) execution rejection', () => {
      const apolloMock = makeApolloMock({ error: typedGraphQlError(404) });
      const fixture = setup(h.Component, h.validConfig, apolloMock);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('[data-testid="not-found-state"]')).not.toBeNull();
    });

    it('shows "not allowed" on a forbidden (403) execution rejection', () => {
      const apolloMock = makeApolloMock({ error: typedGraphQlError(403) });
      const fixture = setup(h.Component, h.validConfig, apolloMock);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('[data-testid="forbidden-state"]')).not.toBeNull();
    });

    it('shows "result too large" when execution returns the too-large sentinel', () => {
      const apolloMock = makeApolloMock({ data: TOO_LARGE_RESULT });
      const fixture = setup(h.Component, h.validConfig, apolloMock);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('[data-testid="too-large-state"]')).not.toBeNull();
    });

    it('shows the generic error state for an untyped rejection (selection validation), never matching text', () => {
      const apolloMock = makeApolloMock({ error: untypedGraphQlError() });
      const fixture = setup(h.Component, h.validConfig, apolloMock);
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('[data-testid="error-state"]')).not.toBeNull();
      expect(el.querySelector('[data-testid="not-found-state"]')).toBeNull();
      expect(el.querySelector('[data-testid="forbidden-state"]')).toBeNull();
    });

    it('shows the generic error state for a plain non-GraphQL rejection too', () => {
      const apolloMock = makeApolloMock({ error: new Error('network down') });
      const fixture = setup(h.Component, h.validConfig, apolloMock);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('[data-testid="error-state"]')).not.toBeNull();
    });

    it('never calls the catalog fetcher on render or refresh', () => {
      const apolloMock = makeApolloMock({ data: h.validRawResult }, { data: h.validRawResult });
      const fixture = setup(h.Component, h.validConfig, apolloMock);
      fixture.detectChanges();
      (fixture.componentInstance as RefreshableWidget).refresh();
      fixture.detectChanges();

      // The catalog fetcher (`queryReportCatalog`) calls Apollo's `query`, never
      // `mutate` (that is `makeExecuteReportFn`'s method) — asserting `query` was
      // never invoked catches a widget that starts reaching for the catalog.
      expect(apolloMock.query).not.toHaveBeenCalled();
    });

    it('invokes the reconfigure input when the "Reconfigure" button is clicked', () => {
      const reconfigure = vi.fn();
      const apolloMock = makeApolloMock();
      const fixture = setup(h.Component, h.staleConfig, apolloMock);
      TestBed.runInInjectionContext(() => {
        fixture.componentRef.setInput('reconfigure', reconfigure);
      });
      fixture.detectChanges();

      const button = fixture.debugElement.query(By.css('[data-testid="reconfigure-button"]'));
      expect(button).not.toBeNull();
      button.nativeElement.click();

      expect(reconfigure).toHaveBeenCalledTimes(1);
    });

    // SPEC CONFORMITY: below desktop width `DashboardComponent.inputsFor` omits `reconfigure`
    // entirely (never wires a callback that would silently no-op on click). The widget's own
    // side of that contract is to render NO button at all when the input is undefined — the
    // out-of-date MESSAGE still shows, only the dead action affordance is gone.
    it('renders no "Reconfigure" button when the reconfigure input is not wired (e.g. below desktop width)', () => {
      const apolloMock = makeApolloMock();
      const fixture = setup(h.Component, h.staleConfig, apolloMock);
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('[data-testid="out-of-date-state"]'),
      ).not.toBeNull();
      expect(fixture.debugElement.query(By.css('[data-testid="reconfigure-button"]'))).toBeNull();
    });

    it('renders a link to /reporting with reportId as its only query param', () => {
      const apolloMock = makeApolloMock({ data: h.validRawResult });
      const fixture = setup(h.Component, h.validConfig, apolloMock);
      fixture.detectChanges();

      const link = fixture.debugElement.query(By.css('[data-testid="report-link"]'));
      expect(link).not.toBeNull();
      expect(link.nativeElement.getAttribute('href')).toBe('/reporting?reportId=r1');
    });
  });
}
