/**
 * Unit tests for report-catalog component logic.
 *
 * Strategy: test the pure-function helpers that the component delegates to, plus
 * direct manipulation of exported filter/color helpers extracted from the component.
 *
 * What is tested here (no Angular TestBed, no injection context):
 *   - filterReports: returns the correct subset when a query matches name / category.name
 *   - categoryColorFromReport: reads color from the report's category relation,
 *     NOT from the CATEGORY_COLORS map (Task 6 — color from the wire).
 *
 * We purposely avoid TestBed so the suite runs in pure Vitest (fast, no JIT).
 * The behavior verified here is "would break if the bug returned":
 *   - Task 5: a plain string query would never reduce the list (computed not reactive).
 *   - Task 6: CATEGORY_COLORS keys 'Ventas' etc. would give the wrong color for a
 *     report whose category.color is '#123456'.
 */

import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import type { ReportCategory, ReportDefinition } from '@aurora';
import { CATEGORY_COLORS } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ReportViewerComponent } from '../report-viewer';
import type { GqlCatalogReport } from './data-access/report-catalog.mappers';
import { categoryColorFromReport, filterReports } from './report-catalog-logic';
import { ReportCatalogComponent } from './report-catalog.component';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

// Color deliberately differs from CATEGORY_COLORS.Ventas ('#f97316') so that a regression
// to the old map-lookup path would return the wrong value and the assertion would catch it.
const catVentas: ReportCategory = { id: 'cat-1', name: 'Ventas', color: '#ff0000' };
const catCustom: ReportCategory = { id: 'cat-2', name: 'CustomCat', color: '#123456' };
const catIam: ReportCategory = { id: 'cat-3', name: 'IAM', color: '#71717a' };

function makeReport(
  partial: Partial<ReportDefinition> & { category: ReportCategory },
): ReportDefinition {
  return {
    id: 'rep-1',
    definitionKey: 'reporting.test',
    name: 'Test Report',
    description: 'desc',
    resultMode: 'client',
    columns: [],
    // Spread partial last so caller values win (id, name, category, etc.)
    ...partial,
  };
}

const repVentas = makeReport({ id: 'r1', name: 'Informe de Ventas', category: catVentas });
const repIam = makeReport({ id: 'r2', name: 'Cuentas IAM por rol', category: catIam });
const repCustom = makeReport({ id: 'r3', name: 'Otro informe', category: catCustom });

const allReports: ReportDefinition[] = [repVentas, repIam, repCustom];

// ---------------------------------------------------------------------------
// Task 5 — filterReports (search fix)
// ---------------------------------------------------------------------------

describe('filterReports', () => {
  it('returns all reports when the query is empty', () => {
    const result = filterReports(allReports, '');
    expect(result).toHaveLength(3);
  });

  it('returns all reports when the query is only whitespace', () => {
    const result = filterReports(allReports, '   ');
    expect(result).toHaveLength(3);
  });

  it('filters by report name (case-insensitive)', () => {
    const result = filterReports(allReports, 'ventas');
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('r1');
  });

  it('filters by category.name (case-insensitive)', () => {
    // 'iam' matches catIam.name — uses category.name, NOT the old category string
    const result = filterReports(allReports, 'iam');
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('r2');
  });

  it('filters by partial match on name', () => {
    const result = filterReports(allReports, 'otro');
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('r3');
  });

  it('returns empty array when query matches nothing', () => {
    const result = filterReports(allReports, 'nada_en_absoluto_xyz');
    expect(result).toHaveLength(0);
  });

  it('is case-insensitive for both name and category.name', () => {
    const result = filterReports(allReports, 'CUSTOMCAT');
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('r3');
  });

  it('clears search restores all reports', () => {
    const afterFilter = filterReports(allReports, 'ventas');
    const afterClear = filterReports(allReports, '');
    expect(afterFilter).toHaveLength(1);
    expect(afterClear).toHaveLength(3);
  });

  it('does not throw when a report has a null category', () => {
    // Reports with null/undefined category (soft-deleted) must not crash filterReports.
    const repNullCat = makeReport({
      id: 'r-null',
      name: 'Sin categoría',
      category: null as unknown as ReportCategory,
    });
    expect(() => filterReports([...allReports, repNullCat], 'ventas')).not.toThrow();
    expect(() => filterReports([...allReports, repNullCat], '')).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// Task 6 — categoryColorFromReport (color from the wire, NOT CATEGORY_COLORS)
// ---------------------------------------------------------------------------

describe('categoryColorFromReport', () => {
  it('uses the color from the report category relation (not CATEGORY_COLORS)', () => {
    // repCustom has category.color = '#123456'
    // 'CustomCat' is NOT a CATEGORY_COLORS key — so if the map were used, we'd get '#6b7280'
    const color = categoryColorFromReport(repCustom);
    expect(color).toBe('#123456');
    // Confirm the map does NOT have 'CustomCat' so the test is meaningful
    expect(CATEGORY_COLORS['CustomCat']).toBeUndefined();
  });

  it('uses the wire color for a known category name (not the CATEGORY_COLORS map entry)', () => {
    // catVentas.color is '#ff0000', deliberately different from CATEGORY_COLORS.Ventas ('#f97316').
    // If the implementation fell back to the map it would return '#f97316' and the assertion fails.
    // This proves the color is read from the object, not looked up in CATEGORY_COLORS.
    const color = categoryColorFromReport(repVentas);
    expect(color).toBe('#ff0000');
    // Sanity: confirm the map entry would have given a different answer
    expect(CATEGORY_COLORS['Ventas']).toBe('#f97316');
    expect(color).not.toBe(CATEGORY_COLORS['Ventas']);
  });

  it('falls back to #71717a when category is null/undefined', () => {
    const repNoCategory = {
      ...repVentas,
      // Simulate a report whose category is null (soft-deleted category)
      category: null as unknown as ReportCategory,
    };
    const color = categoryColorFromReport(repNoCategory);
    expect(color).toBe('#71717a');
  });

  it('does not throw when category is null', () => {
    const repNoCategory = { ...repVentas, category: null as unknown as ReportCategory };
    expect(() => categoryColorFromReport(repNoCategory)).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// Task 5.1 (T-199, design D9) — preselect the report named by `?reportId=`
// ---------------------------------------------------------------------------
//
// `selectReport` is `protected` on the component — narrow, typed escape hatch
// for the spy, mirroring the host-interface convention used elsewhere in this
// codebase (e.g. production-order-position-list.component.spec.ts).
interface SelectReportHost {
  selectReport: (report: ReportDefinition) => void;
}

function catalogRow(id: string, name: string): GqlCatalogReport {
  return {
    id,
    definitionKey: `reporting.${id}`,
    name,
    description: '',
    category: null,
    owner: null,
    updateFrequency: null,
    lastRunAt: null,
    lastRowCount: null,
    isSystem: false,
    visibility: 'private',
    favorites: null,
    resultMode: 'client',
    filterDescriptors: [],
  };
}

/**
 * Renders `ReportCatalogComponent` with a stubbed `ActivatedRoute` (carrying the
 * given query params) and a mocked `Apollo` whose catalog query resolves to
 * `[r1, r2]` only once the caller emits on the returned subject.
 *
 * The resolution is deliberately deferred, not synchronous (`of(...)`): a
 * synchronous resolve would let the `allReports` `toSignal` update DURING the
 * very first `fixture.detectChanges()`, before that same change-detection pass
 * finishes initializing the view — the `#viewer` view-child (required by
 * `selectReport`) would then not exist yet, and the preselection would throw
 * NG0951 in the test despite being unreachable in production (there, Apollo's
 * real HTTP round-trip always resolves after the initial view has stabilized).
 * Emitting through the subject only AFTER the first `detectChanges()` call
 * reproduces that real ordering.
 *
 * `ReportViewerComponent` is shallow-rendered (`overrideComponent` strips its
 * template, same technique as `report-viewer.component.spec.ts`'s mode-dispatch
 * suite) so JSDOM never has to mount the real DataTable/Spartan tree — only the
 * `#viewer` view-child reference itself matters here.
 */
function setup(queryParams: Record<string, string>): {
  fixture: ComponentFixture<ReportCatalogComponent>;
  component: ReportCatalogComponent;
  selectReportSpy: ReturnType<typeof vi.spyOn>;
} {
  const catalogQuery = new Subject<{ data: Record<string, GqlCatalogReport[]> }>();

  TestBed.configureTestingModule({
    imports: [
      ReportCatalogComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: { reporting: {} }, es: { reporting: {} } },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { queryParamMap: convertToParamMap(queryParams) } },
      },
      {
        provide: Apollo,
        useValue: {
          query: vi.fn().mockReturnValue(catalogQuery.asObservable()),
          mutate: vi.fn(),
        },
      },
    ],
  });
  TestBed.overrideComponent(ReportViewerComponent, { set: { imports: [], template: '' } });

  const fixture = TestBed.createComponent(ReportCatalogComponent);
  const component = fixture.componentInstance;
  const selectReportSpy = vi.spyOn(component as unknown as SelectReportHost, 'selectReport');

  // Initial render: `allReports()` is still `[]` (no catalog data yet), so this
  // is exactly when the view — and the `#viewer` child — actually initializes.
  fixture.detectChanges();

  catalogQuery.next({
    data: {
      reportingGetReportingCatalogReport: [
        catalogRow('r1', 'Report One'),
        catalogRow('r2', 'Report Two'),
      ],
    },
  });
  catalogQuery.complete();
  TestBed.flushEffects();

  return { fixture, component, selectReportSpy };
}

describe('ReportCatalogComponent — preselect the report named by `?reportId=` (T-199 task 5.1)', () => {
  it('selects the matching report once the catalog loads, via the same path as a card click', () => {
    const { component, selectReportSpy } = setup({ reportId: 'r2' });

    expect(selectReportSpy).toHaveBeenCalledTimes(1);
    expect(selectReportSpy).toHaveBeenCalledWith(expect.objectContaining({ id: 'r2' }));
    expect(component['selectedReport']()?.id).toBe('r2');
  });

  it('selects nothing when the id is not in the catalog', () => {
    const { component, selectReportSpy } = setup({ reportId: 'does-not-exist' });

    expect(selectReportSpy).not.toHaveBeenCalled();
    expect(component['selectedReport']()).toBeNull();
  });

  it('behaves as before when no reportId parameter is present', () => {
    const { component, selectReportSpy } = setup({});

    expect(selectReportSpy).not.toHaveBeenCalled();
    expect(component['selectedReport']()).toBeNull();
  });
});
