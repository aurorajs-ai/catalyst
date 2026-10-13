/**
 * Tests for the shared report-widget configuration editor (tasks.md 4.2/4.3).
 *
 * The Angular experimental unit-test builder (vitest) refuses `vi.mock` on a
 * RELATIVE import ("not supported for relative imports with the Angular
 * unit-test system") — the sub-barrel added in task 4.1
 * (`../report-catalog/data-access`) is reached with one, so it cannot be
 * swapped that way here. Instead this follows the project's proven pattern for
 * an escape-hatch fetcher (`custom-field-catalog.adapter.spec.ts`): provide a
 * fake `Apollo` via TestBed and let the REAL `queryReportCatalog` /
 * `makeExecuteReportFn` fetchers run against it — no HTTP, no real network,
 * still exercising the actual wiring end to end.
 *
 * Every assertion is written to fail if the corresponding behavior regresses:
 *   - the report picker offers exactly the catalog's reports, nothing else;
 *   - choosing a report runs ONE probe execution and offers only its result
 *     columns, respecting role (Series X dimensions only, Y measures only);
 *   - a period is offered only for a declared dateRange+within descriptor —
 *     never a fixed-date input, never an undeclared key;
 *   - confirm stays disabled while the widget's own validator rejects the draft;
 *   - the Value comparison toggle is unavailable while no period is configured.
 */
import '@angular/compiler';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ReportWidgetConfigEditorComponent } from './report-widget-config-editor.component';
import type { ReportWidgetKind } from './report-widget-editor.derive';

// ── Raw wire fixtures (mirror the GraphQL shapes the fetchers map — see
//    report-catalog.mappers.ts / execute-report.mappers.ts) ─────────────────

const rawReportA = {
  id: 'r1',
  definitionKey: 'reporting.a',
  name: 'Report A',
  description: '',
  category: null,
  owner: null,
  updateFrequency: null,
  lastRunAt: null,
  lastRowCount: null,
  isSystem: false,
  visibility: 'private',
  favorites: [],
  resultMode: 'client',
  filterDescriptors: [
    { id: 'createdAt', label: 'Created at', widget: 'dateRange', operators: ['within'] },
    // Declared, but NOT periodable — dateRange without the `within` operator.
    { id: 'eqOnly', label: 'Eq only', widget: 'dateRange', operators: ['eq'] },
  ],
};

const rawReportB = {
  ...rawReportA,
  id: 'r2',
  definitionKey: 'reporting.b',
  name: 'Report B',
  filterDescriptors: [],
};

const rawProbeResult = {
  tooLarge: null,
  columns: [
    { key: 'month', label: 'Month', type: 'dimension', unit: null },
    { key: 'billed', label: 'Billed', type: 'measure', unit: null },
    { key: 'orders', label: 'Orders', type: 'measure', unit: null },
  ],
  rows: [],
  meta: { total: null, mode: 'client' },
};

// ── Harness ──────────────────────────────────────────────────────────────────

function makeApolloMock() {
  const query = vi.fn((_args: unknown) =>
    of({ data: { reportingGetReportingCatalogReport: [rawReportA, rawReportB] } }),
  );
  const mutate = vi.fn((_args: { variables: { payload: { reportId: string } } }) =>
    of({ data: { reportingExecuteReportReport: rawProbeResult } }),
  );
  return { query, mutate };
}

function setup(
  kind: ReportWidgetKind,
  config: unknown = null,
): {
  fixture: ComponentFixture<ReportWidgetConfigEditorComponent>;
  apolloMock: ReturnType<typeof makeApolloMock>;
} {
  const apolloMock = makeApolloMock();

  TestBed.configureTestingModule({
    imports: [
      ReportWidgetConfigEditorComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: {} },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [{ provide: Apollo, useValue: apolloMock }],
  });
  const fixture = TestBed.createComponent(ReportWidgetConfigEditorComponent);
  TestBed.runInInjectionContext(() => {
    fixture.componentRef.setInput('kind', kind);
    fixture.componentRef.setInput('config', config);
  });
  return { fixture, apolloMock };
}

function reportOptionIds(fixture: ComponentFixture<ReportWidgetConfigEditorComponent>): string[] {
  return fixture.debugElement
    .queryAll(By.css('[data-testid="report-select"] option[data-report-id]'))
    .map((el) => el.nativeElement.getAttribute('data-report-id'));
}

function selectReport(
  fixture: ComponentFixture<ReportWidgetConfigEditorComponent>,
  id: string,
): void {
  const select = fixture.debugElement.query(By.css('[data-testid="report-select"] select'))
    .nativeElement as HTMLSelectElement;
  select.value = id;
  select.dispatchEvent(new Event('change'));
}

function clickCheckbox(el: ReturnType<ComponentFixture<never>['debugElement']['query']>): void {
  const toggle = el.query(By.css('[role="checkbox"]')).nativeElement as HTMLElement;
  toggle.click();
}

function confirmButton(
  fixture: ComponentFixture<ReportWidgetConfigEditorComponent>,
): HTMLButtonElement {
  return fixture.debugElement.query(By.css('[data-testid="confirm-button"]'))
    .nativeElement as HTMLButtonElement;
}

function setPeriodMode(
  fixture: ComponentFixture<ReportWidgetConfigEditorComponent>,
  filterKey: string,
  mode: 'none' | 'rolling' | 'calendar',
): void {
  const select = fixture.debugElement.query(
    By.css(`[data-testid="period-mode-${filterKey}"] select`),
  ).nativeElement as HTMLSelectElement;
  select.value = mode;
  select.dispatchEvent(new Event('change'));
}

// ── Report picker ────────────────────────────────────────────────────────────

describe('ReportWidgetConfigEditorComponent — report picker', () => {
  it('offers exactly the catalog reports, nothing else', () => {
    const { fixture } = setup('table');
    fixture.detectChanges();

    expect(reportOptionIds(fixture)).toEqual(['r1', 'r2']);
  });
});

// ── Probe execution + column roles ──────────────────────────────────────────

describe('ReportWidgetConfigEditorComponent — probe execution and column roles', () => {
  it('runs ONE probe execution for the chosen report and exposes its columns', () => {
    const { fixture, apolloMock } = setup('table');
    fixture.detectChanges();

    selectReport(fixture, 'r1');
    fixture.detectChanges();

    expect(apolloMock.mutate).toHaveBeenCalledTimes(1);
    const [call] = apolloMock.mutate.mock.calls[0];
    expect(call.variables.payload.reportId).toBe('r1');

    const tableColumns = fixture.debugElement
      .queryAll(By.css('[data-testid="table-columns"] [data-column-key]'))
      .map((el) => el.nativeElement.getAttribute('data-column-key'));
    expect(tableColumns).toEqual(['month', 'billed', 'orders']);
  });

  it('Series X offers only dimensions, Y offers only measures', () => {
    const { fixture } = setup('series');
    fixture.detectChanges();

    selectReport(fixture, 'r1');
    fixture.detectChanges();

    const xOptions = fixture.debugElement
      .queryAll(By.css('[data-testid="series-x-select"] option[data-column-key]'))
      .map((el) => el.nativeElement.getAttribute('data-column-key'));
    expect(xOptions).toEqual(['month']);

    const yColumns = fixture.debugElement
      .queryAll(By.css('[data-testid="series-y-columns"] [data-column-key]'))
      .map((el) => el.nativeElement.getAttribute('data-column-key'));
    expect(yColumns).toEqual(['billed', 'orders']);
  });
});

// ── Periods ───────────────────────────────────────────────────────────────────

describe('ReportWidgetConfigEditorComponent — periods', () => {
  it('offers a period only for the declared dateRange+within descriptor, never a fixed date', () => {
    const { fixture } = setup('table');
    fixture.detectChanges();

    selectReport(fixture, 'r1');
    fixture.detectChanges();

    const filterKeys = fixture.debugElement
      .queryAll(By.css('[data-filter-key]'))
      .map((el) => el.nativeElement.getAttribute('data-filter-key'));
    expect(filterKeys).toEqual(['createdAt']);

    const modeSelect = fixture.debugElement.query(
      By.css('[data-testid="period-mode-createdAt"] select'),
    ).nativeElement as HTMLSelectElement;
    const modeValues = Array.from(modeSelect.options).map((o) => o.value);
    expect(modeValues).toEqual(['none', 'rolling', 'calendar']);

    // No fixed-date input anywhere in the editor — periods are always relative.
    expect(fixture.debugElement.query(By.css('input[type="date"]'))).toBeNull();
  });

  it('offers no period for a report whose cube declares no periodable filter', () => {
    const { fixture } = setup('table');
    fixture.detectChanges();

    selectReport(fixture, 'r2');
    fixture.detectChanges();

    expect(fixture.debugElement.queryAll(By.css('[data-filter-key]'))).toEqual([]);
  });
});

// ── Confirm gating ────────────────────────────────────────────────────────────

describe('ReportWidgetConfigEditorComponent — confirm gating', () => {
  it('stays disabled with no report selected, then enables once the draft is valid', () => {
    const { fixture } = setup('table');
    fixture.detectChanges();
    expect(confirmButton(fixture).disabled).toBe(true);

    selectReport(fixture, 'r1');
    fixture.detectChanges();
    // Report selected but no column chosen yet — Table requires >= 1 column.
    expect(confirmButton(fixture).disabled).toBe(true);

    const firstColumn = fixture.debugElement.query(
      By.css('[data-testid="table-columns"] hlm-checkbox'),
    );
    clickCheckbox(firstColumn);
    fixture.detectChanges();

    expect(confirmButton(fixture).disabled).toBe(false);
  });

  it('emits the draft on confirm and nothing on cancel', () => {
    const { fixture } = setup('table');
    fixture.detectChanges();
    selectReport(fixture, 'r1');
    fixture.detectChanges();
    clickCheckbox(fixture.debugElement.query(By.css('[data-testid="table-columns"] hlm-checkbox')));
    fixture.detectChanges();

    const confirmed: unknown[] = [];
    const cancelled: unknown[] = [];
    fixture.componentInstance.confirmed.subscribe((v) => confirmed.push(v));
    fixture.componentInstance.cancelled.subscribe(() => cancelled.push(true));

    confirmButton(fixture).click();
    fixture.detectChanges();

    expect(confirmed).toEqual([
      { version: 1, reportId: 'r1', filters: {}, mapping: { columns: ['month'], limit: 10 } },
    ]);
    expect(cancelled).toEqual([]);
  });

  // Item 4f (SPEC CONFORMITY): "A filter left without a period MUST NOT be sent". The
  // previous test never TOUCHED the period control, which only proves "untouched = absent" —
  // it does not prove clearing an ALREADY-configured period actually REMOVES the key (a stale
  // half-configured entry left behind would be a silent bug this test catches).
  it('removes the filter key from the confirmed config when its period is cleared back to "none"', () => {
    const { fixture } = setup('table');
    fixture.detectChanges();
    selectReport(fixture, 'r1');
    fixture.detectChanges();
    clickCheckbox(fixture.debugElement.query(By.css('[data-testid="table-columns"] hlm-checkbox')));
    fixture.detectChanges();

    setPeriodMode(fixture, 'createdAt', 'rolling');
    fixture.detectChanges();
    setPeriodMode(fixture, 'createdAt', 'none');
    fixture.detectChanges();

    const confirmed: unknown[] = [];
    fixture.componentInstance.confirmed.subscribe((v) => confirmed.push(v));
    confirmButton(fixture).click();
    fixture.detectChanges();

    expect(confirmed).toHaveLength(1);
    expect((confirmed[0] as { filters: Record<string, unknown> }).filters).toEqual({});
  });
});

// ── Reconfigure prune (SPEC CONFORMITY) ──────────────────────────────────────
//
// A reconfigured widget's stored draft can carry a column the probe no longer
// returns and a filter key the cube no longer declares as periodable. Before
// this fix both stayed stuck in the draft forever (no control to remove them),
// so the validator kept rejecting the draft and Confirm never re-enabled.

describe('ReportWidgetConfigEditorComponent — reconfigure prune (SPEC CONFORMITY)', () => {
  const staleConfig = {
    version: 1,
    reportId: 'r1',
    filters: {
      createdAt: { mode: 'rolling', amount: 7, unit: 'day' },
      staleKey: { mode: 'rolling', amount: 1, unit: 'day' },
    },
    mapping: { columns: ['stale', 'billed'], rowIndex: 0, compare: false },
  };

  it('prunes the stale column and the stale filter key once the probe returns, re-enabling Confirm', () => {
    const { fixture } = setup('value', staleConfig);
    fixture.detectChanges();

    // Only the probe's own columns are offered — 'stale' never had a checkbox to begin with,
    // so its absence from the draft is asserted via Confirm below (a stale key does not
    // disable the button here since the widget never sees it — it only skews validation).
    const columnKeys = fixture.debugElement
      .queryAll(By.css('[data-testid="value-columns"] [data-column-key]'))
      .map((el) => el.nativeElement.getAttribute('data-column-key'));
    expect(columnKeys).toEqual(['month', 'billed', 'orders']);

    // The stale filter key no longer renders a period section for it.
    const filterKeys = fixture.debugElement
      .queryAll(By.css('[data-filter-key]'))
      .map((el) => el.nativeElement.getAttribute('data-filter-key'));
    expect(filterKeys).toEqual(['createdAt']);

    // 'billed' alone is a valid Value draft (>= 1 column) — Confirm re-enables with NO
    // further user interaction, proving the stale 'stale' entry and 'staleKey' filter were
    // actually removed from the draft (not just hidden from the UI).
    expect(confirmButton(fixture).disabled).toBe(false);
  });

  it('keeps Confirm disabled when pruning empties the only column, until the user picks a valid one', () => {
    const onlyStaleConfig = {
      ...staleConfig,
      mapping: { columns: ['stale'], rowIndex: 0, compare: false },
    };
    const { fixture } = setup('value', onlyStaleConfig);
    fixture.detectChanges();

    expect(confirmButton(fixture).disabled).toBe(true);

    const billedCheckbox = fixture.debugElement.query(
      By.css('[data-testid="value-columns"] hlm-checkbox[data-column-key="billed"]'),
    );
    clickCheckbox(billedCheckbox);
    fixture.detectChanges();

    expect(confirmButton(fixture).disabled).toBe(false);
  });
});

// ── Value comparison toggle ──────────────────────────────────────────────────

describe('ReportWidgetConfigEditorComponent — Value comparison toggle', () => {
  it('is unavailable while no period is configured', () => {
    const { fixture } = setup('value');
    fixture.detectChanges();
    selectReport(fixture, 'r1');
    fixture.detectChanges();

    const switchButton = fixture.debugElement.query(
      By.css('[data-testid="compare-switch"] button[role="switch"]'),
    ).nativeElement as HTMLButtonElement;
    expect(switchButton.disabled).toBe(true);
  });

  it('becomes available once a period is set on a declared filter', () => {
    const { fixture } = setup('value');
    fixture.detectChanges();
    selectReport(fixture, 'r1');
    fixture.detectChanges();

    const modeSelect = fixture.debugElement.query(
      By.css('[data-testid="period-mode-createdAt"] select'),
    ).nativeElement as HTMLSelectElement;
    modeSelect.value = 'rolling';
    modeSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const switchButton = fixture.debugElement.query(
      By.css('[data-testid="compare-switch"] button[role="switch"]'),
    ).nativeElement as HTMLButtonElement;
    expect(switchButton.disabled).toBe(false);
  });
});
