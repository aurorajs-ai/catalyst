/**
 * TDD spec for the Value report widget (tasks.md 4.4), happy path only.
 *
 * The Angular experimental unit-test builder (vitest) refuses `vi.mock` on a
 * RELATIVE import, so `makeExecuteReportFn` (reached via the sub-barrel
 * `../report-catalog/data-access`) cannot be swapped that way. This follows the
 * project's proven escape-hatch pattern (`report-widget-config-editor.component
 * .spec.ts`, `custom-field-catalog.adapter.spec.ts`): provide a fake `Apollo`
 * via TestBed and let the REAL fetcher run against it — no HTTP, no network.
 *
 * Every assertion fails if the corresponding logic regresses:
 *   - the widget shows the chosen columns of the configured row;
 *   - a row index beyond the result shows the empty state, not an error;
 *   - enabling the comparison runs a SECOND execution with the periods shifted
 *     one step further back (D8) and shows the delta percentage;
 *   - a zero previous value shows no percentage (never Infinity);
 *   - no execution ever sends a `sort`.
 */
import '@angular/compiler';

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ValueReportWidgetComponent } from './value-report-widget.component';

// ── Raw wire fixtures (mirror the shapes execute-report.mappers.ts maps) ─────

function rawResult(rows: unknown[][]) {
  return {
    tooLarge: null,
    columns: [
      { key: 'customer', label: 'Customer', type: 'dimension', unit: null },
      { key: 'billed', label: 'Billed', type: 'measure', unit: null },
    ],
    rows,
    meta: { total: null, mode: 'client' },
  };
}

const baseConfig = {
  version: 1,
  reportId: 'r1',
  filters: {},
  mapping: { columns: ['customer', 'billed'], rowIndex: 0, compare: false },
};

// ── Harness ──────────────────────────────────────────────────────────────────

function makeApolloMock(...results: unknown[]) {
  const mutate = vi.fn();
  for (const result of results) {
    mutate.mockImplementationOnce(() => of({ data: { reportingExecuteReportReport: result } }));
  }
  return { mutate };
}

function setup(
  config: unknown,
  apolloMock: { mutate: ReturnType<typeof vi.fn> },
): ComponentFixture<ValueReportWidgetComponent> {
  TestBed.configureTestingModule({
    imports: [
      ValueReportWidgetComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: { reporting: {} } },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [provideRouter([]), { provide: Apollo, useValue: apolloMock }],
  });
  const fixture = TestBed.createComponent(ValueReportWidgetComponent);
  TestBed.runInInjectionContext(() => {
    fixture.componentRef.setInput('config', config);
  });
  return fixture;
}

function mutateFilters(apolloMock: { mutate: ReturnType<typeof vi.fn> }, callIndex: number) {
  const [call] = apolloMock.mutate.mock.calls[callIndex];
  return call.variables.payload.filters as { id: string; value: { from: string; to: string } }[];
}

// ── Chosen row and columns ───────────────────────────────────────────────────

describe('ValueReportWidgetComponent — chosen row and columns', () => {
  it('shows the chosen columns of the configured row', () => {
    const apolloMock = makeApolloMock(rawResult([['Acme', 120]]));
    const fixture = setup(baseConfig, apolloMock);
    fixture.detectChanges();

    const cells = fixture.debugElement.queryAll(By.css('[data-testid="value-cell"]'));
    const byKey = new Map(
      cells.map((el) => [
        el.nativeElement.getAttribute('data-column-key'),
        el.nativeElement.textContent as string,
      ]),
    );
    expect(byKey.get('customer')).toContain('Acme');
    expect(byKey.get('billed')).toContain('120');
  });

  it('shows the empty state when the row index is beyond the returned rows', () => {
    const apolloMock = makeApolloMock(
      rawResult([
        ['Acme', 120],
        ['Beta', 80],
      ]),
    );
    const config = { ...baseConfig, mapping: { ...baseConfig.mapping, rowIndex: 3 } };
    const fixture = setup(config, apolloMock);
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="empty-state"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="value-cell"]')).toBeNull();
  });
});

// ── Comparison ───────────────────────────────────────────────────────────────

describe('ValueReportWidgetComponent — comparison', () => {
  const compareConfig = {
    version: 1,
    reportId: 'r1',
    filters: { createdAt: { mode: 'rolling', amount: 30, unit: 'day' } },
    mapping: { columns: ['billed'], rowIndex: 0, compare: true },
  };

  it('executes a second time with the period shifted one step further back and shows the delta', () => {
    const apolloMock = makeApolloMock(rawResult([['Acme', 120]]), rawResult([['Acme', 100]]));
    const fixture = setup(compareConfig, apolloMock);
    fixture.detectChanges();

    expect(apolloMock.mutate).toHaveBeenCalledTimes(2);

    // The comparison window for a rolling period re-anchors at the primary
    // window's own `from` (D8) — so the SECOND call's `to` must equal the
    // FIRST call's `from`. A hardcoded/misshifted comparison would fail this.
    const primaryFilters = mutateFilters(apolloMock, 0);
    const compareFilters = mutateFilters(apolloMock, 1);
    expect(compareFilters[0].value.to).toBe(primaryFilters[0].value.from);

    const delta = fixture.debugElement.query(By.css('[data-testid="delta"]'));
    expect(delta).not.toBeNull();
    // Pinned to the exact formatted string (not a substring match) — `formattedDelta`
    // renders `+20.0%` for a 120-vs-100 comparison; a substring check like `toContain('20')`
    // would also pass for a wrong value such as `120%` or `-20.0%`.
    expect((delta!.nativeElement.textContent as string).trim()).toBe('+20.0%');
  });

  it('shows no percentage when the previous value is zero', () => {
    const apolloMock = makeApolloMock(rawResult([['Acme', 120]]), rawResult([['Acme', 0]]));
    const fixture = setup(compareConfig, apolloMock);
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('[data-testid="delta"]'))).toBeNull();
  });

  it('does not run a comparison execution when compare is off', () => {
    const apolloMock = makeApolloMock(rawResult([['Acme', 120]]));
    const fixture = setup(baseConfig, apolloMock);
    fixture.detectChanges();

    expect(apolloMock.mutate).toHaveBeenCalledTimes(1);
  });

  it('does NOT show the comparison-unavailable indicator when the comparison succeeds', () => {
    const apolloMock = makeApolloMock(rawResult([['Acme', 120]]), rawResult([['Acme', 100]]));
    const fixture = setup(compareConfig, apolloMock);
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('[data-testid="comparison-unavailable"]'))).toBeNull();
  });
});

// ── Comparison failure is VISIBLE (SPEC CONFORMITY fix) ──────────────────────
//
// Before this fix, a failed or too-large comparison execution silently fell back to
// showing the primary value with no delta and NO indication anything went wrong — a
// hidden data gap. The primary value must stay (it is NOT invalidated by a
// comparison failure), but the widget must now show a small, visible
// "comparison unavailable" indicator instead of pretending there was no comparison
// configured at all.

describe('ValueReportWidgetComponent — comparison-unavailable indicator (SPEC CONFORMITY)', () => {
  const compareConfig = {
    version: 1,
    reportId: 'r1',
    filters: { createdAt: { mode: 'rolling', amount: 30, unit: 'day' } },
    mapping: { columns: ['billed'], rowIndex: 0, compare: true },
  };

  it('shows the primary value AND a comparison-unavailable indicator when the comparison execution errors', () => {
    const mutate = vi.fn();
    mutate.mockImplementationOnce(() =>
      of({ data: { reportingExecuteReportReport: rawResult([['Acme', 120]]) } }),
    );
    mutate.mockImplementationOnce(() => throwError(() => new Error('comparison failed')));
    const fixture = setup(compareConfig, { mutate });
    fixture.detectChanges();

    // Primary value is still shown — a comparison failure never hides the row itself.
    const cells = fixture.debugElement.queryAll(By.css('[data-testid="value-cell"]'));
    expect(cells).toHaveLength(1);
    expect(cells[0].nativeElement.textContent).toContain('120');

    // No fabricated delta, but a VISIBLE indicator that the comparison could not run.
    expect(fixture.debugElement.query(By.css('[data-testid="delta"]'))).toBeNull();
    const indicator = fixture.debugElement.query(By.css('[data-testid="comparison-unavailable"]'));
    expect(indicator).not.toBeNull();
  });

  it('shows the indicator when the comparison execution returns the too-large sentinel', () => {
    const mutate = vi.fn();
    mutate.mockImplementationOnce(() =>
      of({ data: { reportingExecuteReportReport: rawResult([['Acme', 120]]) } }),
    );
    mutate.mockImplementationOnce(() =>
      of({
        data: {
          reportingExecuteReportReport: { tooLarge: true, columns: [], rows: [], meta: null },
        },
      }),
    );
    const fixture = setup(compareConfig, { mutate });
    fixture.detectChanges();

    const cells = fixture.debugElement.queryAll(By.css('[data-testid="value-cell"]'));
    expect(cells).toHaveLength(1);
    expect(fixture.debugElement.query(By.css('[data-testid="delta"]'))).toBeNull();
    expect(
      fixture.debugElement.query(By.css('[data-testid="comparison-unavailable"]')),
    ).not.toBeNull();
  });
});

// ── Comparison matches the SAME entity across periods (SPEC CONFORMITY) ──────
//
// Before this fix, the comparison row was picked by POSITION (`rowIndex` into the
// comparison result), silently comparing the primary row against whatever entity
// happened to sit at that index in the previous period — not the same entity.

describe('ValueReportWidgetComponent — comparison matches the same entity across periods (SPEC CONFORMITY)', () => {
  const groupedConfig = {
    version: 1,
    reportId: 'r1',
    filters: { createdAt: { mode: 'rolling', amount: 30, unit: 'day' } },
    mapping: { columns: ['customer', 'billed'], rowIndex: 0, compare: true },
  };

  it('computes the delta against the SAME customer even when it sits at a different index in the comparison result', () => {
    const primary = rawResult([
      ['Acme', 120],
      ['Beta', 80],
    ]);
    const comparison = rawResult([
      ['Beta', 70],
      ['Acme', 100],
    ]);
    const apolloMock = makeApolloMock(primary, comparison);
    const fixture = setup(groupedConfig, apolloMock);
    fixture.detectChanges();

    const delta = fixture.debugElement.query(By.css('[data-testid="delta"]'));
    expect(delta).not.toBeNull();
    expect((delta!.nativeElement.textContent as string).trim()).toBe('+20.0%');
  });

  it("shows the comparison-unavailable indicator when the primary row's entity is absent from the comparison result", () => {
    const primary = rawResult([['Acme', 120]]);
    const comparison = rawResult([['Beta', 70]]);
    const apolloMock = makeApolloMock(primary, comparison);
    const fixture = setup(groupedConfig, apolloMock);
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('[data-testid="delta"]'))).toBeNull();
    expect(
      fixture.debugElement.query(By.css('[data-testid="comparison-unavailable"]')),
    ).not.toBeNull();
  });

  it('matches by column KEY, not position, when the comparison result orders its columns differently', () => {
    const primary = rawResult([['Acme', 120]]);
    const comparison = {
      tooLarge: null,
      columns: [
        { key: 'billed', label: 'Billed', type: 'measure', unit: null },
        { key: 'customer', label: 'Customer', type: 'dimension', unit: null },
      ],
      rows: [[100, 'Acme']],
      meta: { total: null, mode: 'client' },
    };
    const apolloMock = makeApolloMock(primary, comparison);
    const fixture = setup(groupedConfig, apolloMock);
    fixture.detectChanges();

    const delta = fixture.debugElement.query(By.css('[data-testid="delta"]'));
    expect(delta).not.toBeNull();
    expect((delta!.nativeElement.textContent as string).trim()).toBe('+20.0%');
  });
});

// ── Comparison matching — ungrouped report (no dimension columns) ───────────
//
// `findComparisonRow` falls back to `rows[rowIndex]` only when the primary
// result has NO dimension columns at all. Every fixture above carries a
// `customer` dimension, so that fallback branch was never exercised.

function ungroupedRawResult(rows: unknown[][]) {
  return {
    tooLarge: null,
    columns: [{ key: 'billed', label: 'Billed', type: 'measure', unit: null }],
    rows,
    meta: { total: null, mode: 'client' },
  };
}

describe('ValueReportWidgetComponent — comparison matching on an ungrouped report (no dimensions)', () => {
  it('falls back to the configured rowIndex on both executions and shows the exact delta', () => {
    const primary = ungroupedRawResult([[999], [120]]);
    const comparison = ungroupedRawResult([[500], [100]]);
    const config = {
      version: 1,
      reportId: 'r1',
      filters: { createdAt: { mode: 'rolling', amount: 30, unit: 'day' } },
      mapping: { columns: ['billed'], rowIndex: 1, compare: true },
    };
    const apolloMock = makeApolloMock(primary, comparison);
    const fixture = setup(config, apolloMock);
    fixture.detectChanges();

    // A broken fallback (e.g. returning null, or always reading index 0) would
    // either hide the delta or compute it against the wrong row (999 vs 500),
    // which would NOT format to '+20.0%'.
    const delta = fixture.debugElement.query(By.css('[data-testid="delta"]'));
    expect(delta).not.toBeNull();
    expect((delta!.nativeElement.textContent as string).trim()).toBe('+20.0%');
  });
});

// ── Comparison matching — multiple dimension columns ─────────────────────────
//
// `findComparisonRow` requires EVERY dimension column to match, not just the
// first one. All prior grouped fixtures used a single dimension (`customer`),
// so a bug that matched on only the first dimension key was never exposed.

function twoDimensionRawResult(rows: unknown[][]) {
  return {
    tooLarge: null,
    columns: [
      { key: 'customer', label: 'Customer', type: 'dimension', unit: null },
      { key: 'region', label: 'Region', type: 'dimension', unit: null },
      { key: 'billed', label: 'Billed', type: 'measure', unit: null },
    ],
    rows,
    meta: { total: null, mode: 'client' },
  };
}

describe('ValueReportWidgetComponent — comparison matching with two dimension columns', () => {
  const twoDimensionConfig = {
    version: 1,
    reportId: 'r1',
    filters: { createdAt: { mode: 'rolling', amount: 30, unit: 'day' } },
    mapping: { columns: ['customer', 'region', 'billed'], rowIndex: 0, compare: true },
  };

  it('computes the delta against the row that matches BOTH dimensions, not the row matching only the first one', () => {
    const primary = twoDimensionRawResult([['Acme', 'EU', 120]]);
    // Index 0 matches `customer` only (region differs); index 1 matches BOTH.
    // A matcher that stops at the first dimension key would pick index 0 (999)
    // and produce a delta that is NOT '+20.0%'.
    const comparison = twoDimensionRawResult([
      ['Acme', 'US', 999],
      ['Acme', 'EU', 100],
    ]);
    const apolloMock = makeApolloMock(primary, comparison);
    const fixture = setup(twoDimensionConfig, apolloMock);
    fixture.detectChanges();

    const delta = fixture.debugElement.query(By.css('[data-testid="delta"]'));
    expect(delta).not.toBeNull();
    expect((delta!.nativeElement.textContent as string).trim()).toBe('+20.0%');
  });

  it('shows the comparison-unavailable indicator when no comparison row matches BOTH dimensions', () => {
    const primary = twoDimensionRawResult([['Acme', 'EU', 120]]);
    // Every candidate matches at most one dimension — no full match exists.
    const comparison = twoDimensionRawResult([
      ['Acme', 'US', 999],
      ['Beta', 'EU', 50],
    ]);
    const apolloMock = makeApolloMock(primary, comparison);
    const fixture = setup(twoDimensionConfig, apolloMock);
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('[data-testid="delta"]'))).toBeNull();
    expect(
      fixture.debugElement.query(By.css('[data-testid="comparison-unavailable"]')),
    ).not.toBeNull();
  });
});

// ── Refresh re-executes (item 4b, SPEC CONFORMITY) ────────────────────────────
//
// The tile's refresh control calls the widget's `RefreshableWidget.refresh()`. The spec
// requires this to RE-RESOLVE the periods and RE-EXECUTE — a second, real Apollo call, not
// a no-op or a replay of the cached result. `resolvePrimaryFilters` computes `now` internally
// (no injectable clock on this widget), so this test asserts what IS observable from outside:
// a second `mutate` call is made, carrying the configured period's filter.

describe('ValueReportWidgetComponent — refresh() re-executes with freshly resolved filters', () => {
  it('issues a second execution on refresh(), re-resolved against the NEW current instant (not cached)', () => {
    vi.useFakeTimers();
    try {
      const firstNow = new Date(2026, 8, 23, 15, 0, 0);
      vi.setSystemTime(firstNow);
      const configWithPeriod = {
        version: 1,
        reportId: 'r1',
        filters: { createdAt: { mode: 'rolling', amount: 30, unit: 'day' } },
        mapping: { columns: ['billed'], rowIndex: 0, compare: false },
      };
      const apolloMock = makeApolloMock(rawResult([['Acme', 120]]), rawResult([['Acme', 130]]));
      const fixture = setup(configWithPeriod, apolloMock);
      fixture.detectChanges();
      expect(apolloMock.mutate).toHaveBeenCalledTimes(1);
      const firstCallFilters = mutateFilters(apolloMock, 0);
      expect(firstCallFilters[0].value.to).toBe(firstNow.toISOString());

      const laterNow = new Date(2026, 8, 23, 16, 0, 0);
      vi.setSystemTime(laterNow);

      fixture.componentInstance.refresh();
      fixture.detectChanges();

      expect(apolloMock.mutate).toHaveBeenCalledTimes(2);
      const secondCallFilters = mutateFilters(apolloMock, 1);
      expect(secondCallFilters).toHaveLength(1);
      expect(secondCallFilters[0].id).toBe('createdAt');
      // Must fail if the widget cached the interval resolved during the first execution.
      expect(secondCallFilters[0].value.to).toBe(laterNow.toISOString());
      expect(secondCallFilters[0].value.to).not.toBe(firstCallFilters[0].value.to);
    } finally {
      vi.useRealTimers();
    }
  });
});

// ── No sort ──────────────────────────────────────────────────────────────────

describe('ValueReportWidgetComponent — no sort', () => {
  it('never sends a sort clause', () => {
    const compareConfig = {
      version: 1,
      reportId: 'r1',
      filters: { createdAt: { mode: 'rolling', amount: 30, unit: 'day' } },
      mapping: { columns: ['billed'], rowIndex: 0, compare: true },
    };
    const apolloMock = makeApolloMock(rawResult([['Acme', 120]]), rawResult([['Acme', 100]]));
    const fixture = setup(compareConfig, apolloMock);
    fixture.detectChanges();

    for (const [call] of apolloMock.mutate.mock.calls) {
      expect(call.variables.payload.sort).toBeUndefined();
    }
  });

  // Item 4e (SPEC CONFORMITY): "Report widgets execute the report by id" — no test in this
  // suite previously asserted the WIRE payload actually carries the configured `reportId`
  // (only the editor's probe execution did, in a different spec file).
  it('sends the configured reportId in the execution payload', () => {
    const apolloMock = makeApolloMock(rawResult([['Acme', 120]]));
    const fixture = setup(baseConfig, apolloMock);
    fixture.detectChanges();

    const [call] = apolloMock.mutate.mock.calls[0];
    expect(call.variables.payload.reportId).toBe('r1');
  });
});
