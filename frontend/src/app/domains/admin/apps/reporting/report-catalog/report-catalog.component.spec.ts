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

import type { ReportCategory, ReportDefinition } from '@aurora';
import { CATEGORY_COLORS } from '@aurora';
import { describe, expect, it } from 'vitest';
import { categoryColorFromReport, filterReports } from './report-catalog-logic';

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
