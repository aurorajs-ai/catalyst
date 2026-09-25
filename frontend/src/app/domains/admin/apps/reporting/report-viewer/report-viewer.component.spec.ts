/**
 * Viewer mode-dispatch tests (T13 judgment-day finding #7).
 *
 * Guards the critical invariant: the viewer chooses the correct table composable
 * based on `resultMode`:
 *   - server  → `usePaginatedDataTable`  (tableBinding has `refetch` + `seed`)
 *   - client  → `useStaticDataTable`     (tableBinding is a plain DataTableResult,
 *                                          no `refetch` method)
 *
 * Mutation check: deleting the `if (mode === 'server')` branch in
 * `ReportViewerComponent.executeReport()` causes both server-mode assertions to fail:
 *   - `tableBinding()` has no `refetch` (useStaticDataTable returns plain DataTableResult)
 *   - `binding.refetch()` is undefined, so the paginate-closure test also fails
 *
 * Bootstrap strategy: `overrideComponent` strips the heavy Spartan/DataTable template
 * imports so JSDOM can instantiate the class without canvas/DOM rendering crashes.
 * TranslocoTestingModule satisfies `inject(TranslocoService)` in the constructor.
 *
 * Timing: Angular effects do not fire until `TestBed.flushEffects()`. After the
 * effect fires it dispatches `void executeReport(...)` — an async Promise. We flush
 * effects, then wait one micro-tick for the Promise to resolve.
 */
import '@angular/compiler';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import type { ExecuteReportParams, ExecuteReportResultFE, ReportDefinition } from '@aurora';
import { ReportFilterFormComponent } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';
import { ReportViewerComponent } from './report-viewer.component';

// ── FilterDescriptor fixture (design D8) ─────────────────────────────────────

const periodDescriptor = {
  id: 'period',
  label: 'Periodo',
  widget: 'dateRange' as const,
  operators: ['within' as const],
};

// ── Fixtures ──────────────────────────────────────────────────────────────────

const mockResult: ExecuteReportResultFE = {
  columns: [
    { key: 'region', role: 'dimension', label: 'Region' },
    { key: 'total', role: 'measure', label: 'Total' },
  ],
  rows: [['Spain', 100]],
  meta: { total: 1, mode: 'server' },
};

function makeReport(
  resultMode: 'client' | 'server',
  filterDescriptors: ReportDefinition['filterDescriptors'] = [],
): ReportDefinition {
  return {
    id: 'r1',
    definitionKey: 'reporting.pilot',
    name: 'Test',
    description: '',
    category: { id: 'cat-test', name: 'Test', color: '#71717a' },
    resultMode,
    columns: mockResult.columns,
    filterDescriptors,
  };
}

function makeSpy() {
  const calls: ExecuteReportParams[] = [];
  const fn = (params: ExecuteReportParams) => {
    calls.push(params);
    return of(mockResult);
  };
  return { fn, calls };
}

// ── Helper ────────────────────────────────────────────────────────────────────

/**
 * Flush Angular effects and wait for the async executeReport chain to settle.
 *
 * Flow: setInput() → effect() queued → flushEffects() runs it →
 *       void executeReport(...) → Promise(adapter.fetch) resolves (micro-tick).
 */
async function runEffectsAndFlush(): Promise<void> {
  TestBed.flushEffects();
  // One micro-tick: resolves the `firstValueFrom(of(mockResult))` Promise inside fetch().
  await Promise.resolve();
  // One more: gives signal assignments (`tableBinding.set(...)`) a chance to propagate.
  await Promise.resolve();
}

// ── Suite ─────────────────────────────────────────────────────────────────────

describe('ReportViewerComponent — mode dispatch', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        ReportViewerComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: { reporting: {} }, es: { reporting: {} } },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });

    // Strip heavy Spartan / DataTable imports so JSDOM can instantiate the class.
    TestBed.overrideComponent(ReportViewerComponent, { set: { imports: [], template: '' } });
  });

  // ── Server mode ─────────────────────────────────────────────────────────────

  describe('server mode', () => {
    it('uses usePaginatedDataTable — tableBinding has refetch and seed', async () => {
      const spy = makeSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('server'));
      fixture.detectChanges();
      await runEffectsAndFlush();

      const binding = component['tableBinding']() as unknown as Record<string, unknown> | null;
      expect(binding).not.toBeNull();
      // PaginatedDataTable exposes `refetch` and `seed`; StaticDataTable does not.
      // Reverting the server branch → useStaticDataTable → no refetch → test fails.
      expect(typeof binding?.['refetch']).toBe('function');
      expect(typeof binding?.['seed']).toBe('function');
    });

    it('paginate closure calls executeFn again when invoked with new pagination', async () => {
      const spy = makeSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('server'));
      fixture.detectChanges();
      await runEffectsAndFlush();

      // Initial fetch happened once.
      const callsAfterInit = spy.calls.length;
      expect(callsAfterInit).toBe(1);

      // refetch() invokes the paginate closure → adapter.fetch() → executeFn again.
      // This is the exact path that fires on every TanStack page/sort change.
      const binding = component['tableBinding']() as unknown as { refetch: () => Promise<void> };
      await binding.refetch();

      // Removing the server branch makes refetch() undefined → TypeError above.
      // Even if it somehow existed, executeFn would not be called again.
      expect(spy.calls.length).toBeGreaterThan(callsAfterInit);
    });

    it('forwards binding.state().sorting as sort (no rowId fallback) on refetch', async () => {
      const spy = makeSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('server'));
      fixture.detectChanges();
      await runEffectsAndFlush();

      const binding = component['tableBinding']() as unknown as {
        refetch: () => Promise<void>;
        sort: { set: (s: { id: string; desc: boolean }[]) => void };
      };
      binding.sort.set([{ id: 'total', desc: true }]);
      await binding.refetch();

      const lastCall = spy.calls[spy.calls.length - 1];
      // Raw TanStack SortingState — no 'rowId' entry (query.order's fallback column
      // is not a cube key and would fail the engine's whitelist validation).
      expect(lastCall.sort).toEqual([{ id: 'total', desc: true }]);
      expect(lastCall.sort?.some((s) => s.id === 'rowId')).toBe(false);
    });

    it('refetch on page 2 forwards pagination.page === 2', async () => {
      const spy = makeSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('server'));
      fixture.detectChanges();
      await runEffectsAndFlush();

      const binding = component['tableBinding']() as unknown as {
        table: { setPageIndex: (i: number) => void };
      };
      // TanStack pageIndex is 0-based — pageIndex 1 is the SECOND page.
      binding.table.setPageIndex(1);
      await runEffectsAndFlush();

      const lastCall = spy.calls[spy.calls.length - 1];
      expect(lastCall.pagination?.page).toBe(2);
    });

    it('the table pageSize equals the initial fetch pageSize, and page 2 requests the SAME pageSize (offset = pageSize)', async () => {
      const spy = makeSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('server'));
      fixture.detectChanges();
      await runEffectsAndFlush();

      const initialPageSize = spy.calls[0].pagination?.pageSize;
      expect(initialPageSize).toBeDefined();

      const binding = component['tableBinding']() as unknown as {
        table: { setPageIndex: (i: number) => void };
        state: () => { pagination: { pageSize: number } };
      };
      // The table's own pagination state must already match the pageSize used to
      // fetch page 1 — otherwise TanStack starts life on a different page size than
      // the data it was seeded with.
      expect(binding.state().pagination.pageSize).toBe(initialPageSize);

      // TanStack pageIndex is 0-based — pageIndex 1 is the SECOND page.
      binding.table.setPageIndex(1);
      await runEffectsAndFlush();

      const secondCall = spy.calls[spy.calls.length - 1];
      // Page 2's pageSize must equal page 1's — otherwise the implied offset
      // (pageIndex * pageSize) does not equal the number of rows already fetched,
      // producing an overlapping or duplicate page.
      expect(secondCall.pagination?.pageSize).toBe(initialPageSize);
      expect(secondCall.pagination?.page).toBe(2);
    });

    it('a sort change resets the page to 1, even from page 2', async () => {
      const spy = makeSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('server'));
      fixture.detectChanges();
      await runEffectsAndFlush();

      const binding = component['tableBinding']() as unknown as {
        table: { setPageIndex: (i: number) => void; setSorting: (s: unknown) => void };
        state: () => { pagination: { pageIndex: number } };
      };
      binding.table.setPageIndex(1);
      await runEffectsAndFlush();
      expect(spy.calls[spy.calls.length - 1].pagination?.page).toBe(2);

      // Real TanStack path (not the atom's own .sort.set — that bypasses the
      // composable's onSortingChange reset-then-refetch wiring).
      binding.table.setSorting([{ id: 'total', desc: true }]);
      await runEffectsAndFlush();

      expect(binding.state().pagination.pageIndex).toBe(0);
      expect(spy.calls[spy.calls.length - 1].pagination?.page).toBe(1);
    });

    it('Apply resets the page to 1, even from page 2', async () => {
      const spy = makeSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('server', [periodDescriptor]));
      fixture.detectChanges();
      await runEffectsAndFlush();

      const initialBinding = component['tableBinding']() as unknown as {
        table: { setPageIndex: (i: number) => void };
      };
      initialBinding.table.setPageIndex(1);
      await runEffectsAndFlush();
      expect(spy.calls[spy.calls.length - 1].pagination?.page).toBe(2);

      component['onFiltersChange']([
        {
          id: 'period',
          operator: 'within' as const,
          value: { from: '2026-09-01T00:00:00.000Z', to: '2026-09-08T00:00:00.000Z' },
        },
      ]);
      await runEffectsAndFlush();

      expect(spy.calls[spy.calls.length - 1].pagination?.page).toBe(1);
    });

    it('keeps the applied filters across page changes', async () => {
      const spy = makeSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('server', [periodDescriptor]));
      fixture.detectChanges();
      await runEffectsAndFlush();

      const appliedFilters = [
        {
          id: 'period',
          operator: 'within' as const,
          value: { from: '2026-09-01T00:00:00.000Z', to: '2026-09-08T00:00:00.000Z' },
        },
      ];
      component['onFiltersChange'](appliedFilters);
      await runEffectsAndFlush();

      // A subsequent page change (refetch via the paginate closure) must still
      // carry the SAME applied filters, not just the initial fetch.
      const binding = component['tableBinding']() as unknown as { refetch: () => Promise<void> };
      await binding.refetch();

      const lastCall = spy.calls[spy.calls.length - 1];
      expect(lastCall.filters).toEqual(appliedFilters);
    });
  });

  // ── Client mode ─────────────────────────────────────────────────────────────

  describe('client mode', () => {
    it('uses useStaticDataTable — tableBinding has no refetch method', async () => {
      const spy = makeSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('client'));
      fixture.detectChanges();
      await runEffectsAndFlush();

      const binding = component['tableBinding']() as unknown as Record<string, unknown> | null;
      expect(binding).not.toBeNull();
      // StaticDataTable returns a plain DataTableResult — no `refetch`.
      expect(typeof binding?.['refetch']).not.toBe('function');
    });

    it('calls executeFn exactly once — no re-fetch on change detection', async () => {
      const spy = makeSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('client'));
      fixture.detectChanges();
      await runEffectsAndFlush();

      const callsAfterInit = spy.calls.length;

      // Another detectChanges cycle must NOT trigger a re-fetch.
      fixture.detectChanges();
      await runEffectsAndFlush();

      expect(spy.calls.length).toBe(callsAfterInit);
    });

    it('re-executes with the new filters when Apply is triggered (onFiltersChange)', async () => {
      const spy = makeSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('client', [periodDescriptor]));
      fixture.detectChanges();
      await runEffectsAndFlush();

      const callsAfterInit = spy.calls.length;

      const appliedFilters = [
        {
          id: 'period',
          operator: 'within' as const,
          value: { from: '2026-09-01T00:00:00.000Z', to: '2026-09-08T00:00:00.000Z' },
        },
      ];
      component['onFiltersChange'](appliedFilters);
      await runEffectsAndFlush();

      expect(spy.calls.length).toBeGreaterThan(callsAfterInit);
      expect(spy.calls[spy.calls.length - 1].filters).toEqual(appliedFilters);
    });
  });
});

// ── Filter form persistence across Apply (full render) ────────────────────────
//
// Apply sets state 'loading'. If the filter form only exists inside
// @case('populated'), Angular destroys it during 'loading' and recreates it
// empty when 'populated' comes back — dropping whatever the user just applied.
// These tests render the REAL template (no overrideComponent) so the form's
// actual lifecycle across the loading/populated transition is exercised.
describe('ReportViewerComponent — filter form survives the loading round trip', () => {
  // JSDOM has no ResizeObserver; the real `au-data-table` (rendered here, unlike
  // the mode-dispatch describe above which strips it) uses one via Spartan/CDK.
  // A minimal stub is enough — these tests assert on the filter form, not on
  // any table-sizing behavior.
  beforeAll(() => {
    if (typeof globalThis.ResizeObserver === 'undefined') {
      (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
      };
    }
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        ReportViewerComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: { reporting: {} }, es: { reporting: {} } },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });
  });

  function queryFilterForm(
    fixture: ComponentFixture<ReportViewerComponent>,
  ): ReportFilterFormComponent {
    const debug = fixture.debugElement.query(By.directive(ReportFilterFormComponent));
    expect(debug).not.toBeNull();
    return debug.componentInstance as ReportFilterFormComponent;
  }

  it('the form still holds the applied from/to after Apply resolves', async () => {
    const spy = makeSpy();
    const fixture = TestBed.createComponent(ReportViewerComponent);
    const component = fixture.componentInstance;

    component.setExecuteFn(spy.fn);
    fixture.componentRef.setInput('report', makeReport('server', [periodDescriptor]));
    fixture.detectChanges();
    await runEffectsAndFlush();
    fixture.detectChanges();

    const form = queryFilterForm(fixture).form;
    form.controls['period_from'].setValue('2026-09-01');
    form.controls['period_to'].setValue('2026-09-07');
    queryFilterForm(fixture).onApply();

    await runEffectsAndFlush();
    fixture.detectChanges();

    const formAfter = queryFilterForm(fixture).form;
    expect(formAfter.value['period_from']).toBe('2026-09-01');
    expect(formAfter.value['period_to']).toBe('2026-09-07');
  });

  it('a second Apply with only "to" changed still sends a complete within filter', async () => {
    const spy = makeSpy();
    const fixture = TestBed.createComponent(ReportViewerComponent);
    const component = fixture.componentInstance;

    component.setExecuteFn(spy.fn);
    fixture.componentRef.setInput('report', makeReport('server', [periodDescriptor]));
    fixture.detectChanges();
    await runEffectsAndFlush();
    fixture.detectChanges();

    const firstForm = queryFilterForm(fixture);
    firstForm.form.controls['period_from'].setValue('2026-09-01');
    firstForm.form.controls['period_to'].setValue('2026-09-07');
    firstForm.onApply();
    await runEffectsAndFlush();
    fixture.detectChanges();

    // Only "to" changes on the second Apply — "from" is NOT re-entered.
    const secondForm = queryFilterForm(fixture);
    secondForm.form.controls['period_to'].setValue('2026-09-08');
    secondForm.onApply();
    await runEffectsAndFlush();

    const lastCall = spy.calls[spy.calls.length - 1];
    const periodFilter = lastCall.filters?.find((f) => f.id === 'period');
    expect(periodFilter).toBeDefined();
    expect(periodFilter?.operator).toBe('within');
    expect(periodFilter?.value.from).toBeDefined();
    expect(periodFilter?.value.to).toBeDefined();
  });
});
