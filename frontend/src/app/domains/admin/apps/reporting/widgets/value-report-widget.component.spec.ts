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
import { of } from 'rxjs';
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
    expect(delta!.nativeElement.textContent).toContain('20');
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
});
