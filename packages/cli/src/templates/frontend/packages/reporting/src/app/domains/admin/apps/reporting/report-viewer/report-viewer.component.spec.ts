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
import { DestroyRef, type EnvironmentInjector } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import type { ExecuteReportParams, ExecuteReportResultFE, ReportDefinition } from '@aurora';
import { ReportFilterFormComponent, TablePagination } from '@aurora';
import { DataTableLayoutStore, SessionStorageDataTableLayoutStore } from '@aurora/components';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of, Subject, throwError } from 'rxjs';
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

/**
 * A controllable spy whose executeFn returns a Subject-backed observable per
 * call that does NOT emit until the test explicitly resolves it.
 *
 * `makeSpy()`'s synchronous `of(mockResult)` resolves before a test can ever
 * call `fixture.detectChanges()` while `viewerKind()` genuinely reads 'loading'
 * — Angular's `@switch` only destroys/recreates a case's view when CD runs
 * against a DIFFERENT discriminant than the one last rendered, and CD is only
 * ever invoked at the fixed points a test calls it. If 'loading' is never the
 * value CD sees, the 'populated' case's content (including a filter form nested
 * inside it) is never destroyed at all, and an assertion made afterward would
 * pass whether or not the form's lifecycle is actually tied to that case.
 */
function makeControllableSpy() {
  const calls: ExecuteReportParams[] = [];
  const subjects: Subject<ExecuteReportResultFE>[] = [];
  const fn = (params: ExecuteReportParams) => {
    calls.push(params);
    const subject = new Subject<ExecuteReportResultFE>();
    subjects.push(subject);
    return subject.asObservable();
  };
  return { fn, calls, subjects };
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

    it('a later Apply resolving before an earlier one wins — the earlier response is discarded', async () => {
      const spy = makeControllableSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('server'));
      fixture.detectChanges();
      TestBed.flushEffects();

      // Resolve the initial fetch (call 0) so the viewer reaches 'populated'.
      spy.subjects[0].next({ ...mockResult, rows: [['Initial', 0]] });
      spy.subjects[0].complete();
      await Promise.resolve();
      await Promise.resolve();

      // Apply #1 (call 1) — left pending.
      component['onFiltersChange']([]);
      // Apply #2 (call 2) — started while call 1 is STILL in flight.
      component['onFiltersChange']([]);
      expect(spy.calls.length).toBe(3);

      // Resolve the NEWER request (call 2) first, with 'B' rows.
      spy.subjects[2].next({ ...mockResult, rows: [['B', 2]] });
      spy.subjects[2].complete();
      await Promise.resolve();
      await Promise.resolve();

      const bindingAfterNewer = component['tableBinding']() as unknown as {
        data: () => { rows: unknown[] };
      };
      expect(bindingAfterNewer.data().rows).toEqual([['B', 2]]);

      // Now resolve the OLDER, stale request (call 1) with 'A' rows — MUST be
      // ignored: a real out-of-order response here would clobber the table
      // built from the newer request's result.
      spy.subjects[1].next({ ...mockResult, rows: [['A', 1]] });
      spy.subjects[1].complete();
      await Promise.resolve();
      await Promise.resolve();

      // tableBinding is a whole new object on every successful executeReport —
      // identity equality proves the stale response never reached rebuildPaginatedTable.
      expect(component['tableBinding']()).toBe(bindingAfterNewer);
      expect(bindingAfterNewer.data().rows).toEqual([['B', 2]]);
    });

    it('an error from a stale (superseded) request does not override the newer populated state', async () => {
      const spy = makeControllableSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('server'));
      fixture.detectChanges();
      TestBed.flushEffects();

      // Resolve the initial fetch (call 0) so the viewer reaches 'populated'.
      spy.subjects[0].next({ ...mockResult, rows: [['Initial', 0]] });
      spy.subjects[0].complete();
      await Promise.resolve();
      await Promise.resolve();

      // Apply #1 (call 1) — left pending.
      component['onFiltersChange']([]);
      // Apply #2 (call 2) — started while call 1 is STILL in flight.
      component['onFiltersChange']([]);
      expect(spy.calls.length).toBe(3);

      // Resolve the NEWER request (call 2) first, with success.
      spy.subjects[2].next({ ...mockResult, rows: [['B', 2]] });
      spy.subjects[2].complete();
      await Promise.resolve();
      await Promise.resolve();

      expect(component['viewerKind']()).toBe('populated');

      // Now the OLDER, stale request (call 1) rejects — MUST be ignored: without
      // the catch-path sequence guard, this would flip the viewer to 'error' even
      // though the newer request already succeeded.
      spy.subjects[1].error({ status: 500 });
      await Promise.resolve();
      await Promise.resolve();

      expect(component['viewerKind']()).toBe('populated');
      const binding = component['tableBinding']() as unknown as {
        data: () => { rows: unknown[] };
      };
      expect(binding.data().rows).toEqual([['B', 2]]);
    });

    it('an error from a request superseded by deselecting the report does not override no-selection', async () => {
      const spy = makeControllableSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('server'));
      fixture.detectChanges();
      TestBed.flushEffects();

      // Initial fetch (call 0) — left pending.
      expect(spy.calls.length).toBe(1);
      expect(component['viewerKind']()).toBe('loading');

      // Deselect the report while the fetch is still in flight.
      fixture.componentRef.setInput('report', null);
      fixture.detectChanges();
      TestBed.flushEffects();

      expect(component['viewerKind']()).toBe('no-selection');

      // The stale, now-superseded request rejects — MUST be ignored: without the
      // `requestSeq++` bump on the no-selection branch, this would flip the
      // viewer away from 'no-selection'.
      spy.subjects[0].error({ status: 500 });
      await Promise.resolve();
      await Promise.resolve();

      expect(component['viewerKind']()).toBe('no-selection');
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

    it('marks the measure column as numeric and the dimension column as not, in exportColumns', async () => {
      const spy = makeSpy();
      const fixture = TestBed.createComponent(ReportViewerComponent);
      const component = fixture.componentInstance;

      component.setExecuteFn(spy.fn);
      fixture.componentRef.setInput('report', makeReport('client'));
      fixture.detectChanges();
      await runEffectsAndFlush();

      // mockResult.columns: 'region' (dimension), 'total' (measure) — see fixture above.
      const exportColumns = component['exportColumns'] as { key: string; numeric?: boolean }[];
      const region = exportColumns.find((c) => c.key === 'region');
      const total = exportColumns.find((c) => c.key === 'total');
      expect(region?.numeric).toBeUndefined();
      expect(total?.numeric).toBe(true);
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
      providers: [{ provide: DataTableLayoutStore, useClass: SessionStorageDataTableLayoutStore }],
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

  it('the form still exists and keeps the applied from/to WHILE state is loading, and after it resolves', async () => {
    const spy = makeControllableSpy();
    const fixture = TestBed.createComponent(ReportViewerComponent);
    const component = fixture.componentInstance;

    component.setExecuteFn(spy.fn);
    fixture.componentRef.setInput('report', makeReport('server', [periodDescriptor]));
    fixture.detectChanges();
    TestBed.flushEffects();

    // Resolve the INITIAL fetch (triggered by the report input effect) so the
    // viewer reaches 'populated' before Apply.
    spy.subjects[0].next(mockResult);
    spy.subjects[0].complete();
    await Promise.resolve();
    await Promise.resolve();
    fixture.detectChanges();

    const form = queryFilterForm(fixture).form;
    form.controls['period_from'].setValue('2026-09-01');
    form.controls['period_to'].setValue('2026-09-07');
    queryFilterForm(fixture).onApply();

    // `executeReport` sets state to 'loading' SYNCHRONOUSLY, before its first
    // `await` — by the time `onApply()` returns, the signal already reads
    // 'loading', even though the Apply fetch has not resolved yet (the Subject
    // has not emitted).
    expect(component['viewerKind']()).toBe('loading');
    fixture.detectChanges();

    // Render the genuinely-active 'loading' branch. If the filter form were
    // nested inside @case('populated'), THIS detectChanges() call destroys it
    // and the query below returns null.
    const formWhileLoading = queryFilterForm(fixture);
    expect(formWhileLoading.form.value['period_from']).toBe('2026-09-01');
    expect(formWhileLoading.form.value['period_to']).toBe('2026-09-07');

    // Resolve the Apply fetch.
    spy.subjects[1].next(mockResult);
    spy.subjects[1].complete();
    await Promise.resolve();
    await Promise.resolve();
    fixture.detectChanges();

    const formAfter = queryFilterForm(fixture).form;
    expect(formAfter.value['period_from']).toBe('2026-09-01');
    expect(formAfter.value['period_to']).toBe('2026-09-07');
  });

  it('a second Apply with only "to" changed still sends a complete within filter', async () => {
    const spy = makeControllableSpy();
    const fixture = TestBed.createComponent(ReportViewerComponent);
    const component = fixture.componentInstance;

    component.setExecuteFn(spy.fn);
    fixture.componentRef.setInput('report', makeReport('server', [periodDescriptor]));
    fixture.detectChanges();
    TestBed.flushEffects();

    spy.subjects[0].next(mockResult);
    spy.subjects[0].complete();
    await Promise.resolve();
    await Promise.resolve();
    fixture.detectChanges();

    const firstForm = queryFilterForm(fixture);
    firstForm.form.controls['period_from'].setValue('2026-09-01');
    firstForm.form.controls['period_to'].setValue('2026-09-07');
    firstForm.onApply();

    expect(component['viewerKind']()).toBe('loading');
    fixture.detectChanges(); // genuinely render the loading branch

    spy.subjects[1].next(mockResult);
    spy.subjects[1].complete();
    await Promise.resolve();
    await Promise.resolve();
    fixture.detectChanges();

    // Only "to" changes on the second Apply — "from" is NOT re-entered.
    const secondForm = queryFilterForm(fixture);
    secondForm.form.controls['period_to'].setValue('2026-09-08');
    secondForm.onApply();

    expect(component['viewerKind']()).toBe('loading');
    fixture.detectChanges(); // genuinely render the loading branch again

    spy.subjects[2].next(mockResult);
    spy.subjects[2].complete();
    await Promise.resolve();
    await Promise.resolve();

    const lastCall = spy.calls[spy.calls.length - 1];
    const periodFilter = lastCall.filters?.find((f) => f.id === 'period');
    expect(periodFilter).toBeDefined();
    expect(periodFilter?.operator).toBe('within');
    expect(periodFilter?.value.from).toBeDefined();
    expect(periodFilter?.value.to).toBeDefined();
  });

  it('the table starts on a page size that is one of the pageSizes options offered to the user', async () => {
    const spy = makeSpy();
    const fixture = TestBed.createComponent(ReportViewerComponent);
    const component = fixture.componentInstance;

    component.setExecuteFn(spy.fn);
    fixture.componentRef.setInput('report', makeReport('server'));
    fixture.detectChanges();
    await runEffectsAndFlush();
    fixture.detectChanges();

    const paginationDebug = fixture.debugElement.query(By.directive(TablePagination));
    expect(paginationDebug).not.toBeNull();
    const pageSizeOptions: number[] = (
      paginationDebug.componentInstance as { pageSizes: () => number[] }
    ).pageSizes();

    const binding = component['tableBinding']() as unknown as {
      state: () => { pagination: { pageSize: number } };
    };
    const currentPageSize = binding.state().pagination.pageSize;

    // The pageSize the table actually starts on (= the pageSize page 1 was fetched
    // with) must be selectable from the dropdown — otherwise the selector shows a
    // value the user never chose and cannot return to after picking another size.
    expect(pageSizeOptions).toContain(currentPageSize);
  });

  it('renders no filter form in the forbidden state', async () => {
    const fixture = TestBed.createComponent(ReportViewerComponent);
    const component = fixture.componentInstance;

    component.setExecuteFn(() => throwError(() => ({ status: 403 })));
    fixture.componentRef.setInput('report', makeReport('server', [periodDescriptor]));
    fixture.detectChanges();
    await runEffectsAndFlush();
    fixture.detectChanges();

    expect(component['viewerKind']()).toBe('forbidden');
    const formDebug = fixture.debugElement.query(By.directive(ReportFilterFormComponent));
    expect(formDebug).toBeNull();
  });
});

// ── Table lifecycle ───────────────────────────────────────────────────────────
//
// `injectTable` registers an effect and a cleanup on the injector it runs in. Each rebuild gets
// its own injector, so the previous table is released instead of living until the component dies.

describe('ReportViewerComponent — table lifecycle', () => {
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
    TestBed.overrideComponent(ReportViewerComponent, { set: { imports: [], template: '' } });
  });

  async function mountAndWatchFirstTable(mode: 'client' | 'server') {
    const spy = makeSpy();
    const fixture = TestBed.createComponent(ReportViewerComponent);
    const component = fixture.componentInstance;
    component.setExecuteFn(spy.fn);
    fixture.componentRef.setInput('report', makeReport(mode, [periodDescriptor]));
    fixture.detectChanges();
    await runEffectsAndFlush();

    const firstInjector = component['tableInjector'] as EnvironmentInjector;
    const released = vi.fn();
    firstInjector.get(DestroyRef).onDestroy(released);
    return { fixture, component, released };
  }

  it.each(['client', 'server'] as const)(
    'releases the previous %s table when a rebuild replaces it',
    async (mode) => {
      const { component, released } = await mountAndWatchFirstTable(mode);

      component['onFiltersChange']([]);
      await runEffectsAndFlush();

      expect(released).toHaveBeenCalledTimes(1);
    },
  );

  it('builds no table when a fetch settles after the component was destroyed', async () => {
    const spy = makeControllableSpy();
    const fixture = TestBed.createComponent(ReportViewerComponent);
    const component = fixture.componentInstance;
    component.setExecuteFn(spy.fn);
    fixture.componentRef.setInput('report', makeReport('server'));
    fixture.detectChanges();
    TestBed.flushEffects();
    expect(spy.subjects).toHaveLength(1);

    fixture.destroy();
    spy.subjects[0].next(mockResult);
    spy.subjects[0].complete();
    await runEffectsAndFlush();

    expect(component['tableInjector']).toBeNull();
    expect(component['tableBinding']()).toBeNull();
  });

  it('releases the table when the component is destroyed', async () => {
    const { fixture, released } = await mountAndWatchFirstTable('server');

    fixture.destroy();

    expect(released).toHaveBeenCalledTimes(1);
  });
});
