/**
 * Unit tests for report-catalog.mappers.ts
 *
 * What is tested here (no Angular, no Apollo):
 *   - mapGqlCatalogToReportDefinitions: maps backend ReportingCatalogReport rows
 *     (design D8 — the catalog read-model type, NOT the persisted ReportingReport)
 *     from the catalog query → ReportDefinition[] (frontend type).
 *
 * Backend contract (design D8):
 *   ReportingCatalogReport { id, definitionKey, name, description,
 *     category { id name color }, owner, updateFrequency,
 *     isSystem, visibility, lastRunAt, lastRowCount, favorites,
 *     resultMode, filterDescriptors { id label widget operators } }
 *   No `selection` field — execution is by report instance now (design D2).
 */

import { describe, expect, it } from 'vitest';
import type { GqlCatalogReport } from './report-catalog.mappers';
import { extractFavoriteIds, mapGqlCatalogToReportDefinitions } from './report-catalog.mappers';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const rowFull: GqlCatalogReport = {
  id: 'uuid-001',
  definitionKey: 'reporting.pilot',
  name: 'Informe piloto',
  description: 'Descripción del informe piloto',
  category: { id: 'cat-1', name: 'Ventas', color: '#f97316' },
  owner: 'Equipo Comercial',
  updateFrequency: 'Diario',
  lastRunAt: '2026-06-28T10:00:00.000Z',
  lastRowCount: 42,
  isSystem: true,
  visibility: 'public',
  favorites: [],
  resultMode: 'server',
  filterDescriptors: [
    { id: 'period', label: 'Periodo', widget: 'dateRange', operators: ['within'] },
  ],
};

const rowMinimal: GqlCatalogReport = {
  id: 'uuid-002',
  definitionKey: 'reporting.minimal',
  name: 'Mínimo',
  description: 'Sin opcionales',
  category: { id: 'cat-2', name: 'RRHH', color: '#8b5cf6' },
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

/** Row where the current account has favorited this report. */
const rowFavorited: GqlCatalogReport = {
  ...rowFull,
  id: 'uuid-003',
  favorites: [{ id: 'account-abc' }],
};

/**
 * Row with category: null — simulates a report whose category was soft-deleted
 * (the backend SDL declares category as nullable).
 */
const rowNullCategory: GqlCatalogReport = {
  id: 'uuid-004',
  definitionKey: 'reporting.orphan',
  name: 'Informe sin categoría',
  description: 'Categoría eliminada',
  category: null,
  owner: null,
  updateFrequency: null,
  lastRunAt: null,
  lastRowCount: null,
  isSystem: true,
  visibility: 'public',
  favorites: [],
  resultMode: 'client',
  filterDescriptors: [],
};

// ---------------------------------------------------------------------------
// mapGqlCatalogToReportDefinitions
// ---------------------------------------------------------------------------

describe('mapGqlCatalogToReportDefinitions', () => {
  it('returns an array with the same length as the input', () => {
    const result = mapGqlCatalogToReportDefinitions([rowFull, rowMinimal]);
    expect(result).toHaveLength(2);
  });

  it('maps id, definitionKey, name, description, category', () => {
    const [def] = mapGqlCatalogToReportDefinitions([rowFull]);
    expect(def.id).toBe('uuid-001');
    expect(def.definitionKey).toBe('reporting.pilot');
    expect(def.name).toBe('Informe piloto');
    expect(def.description).toBe('Descripción del informe piloto');
    expect(def.category).toEqual({ id: 'cat-1', name: 'Ventas', color: '#f97316' });
  });

  it('maps category.color from the wire (D4 — not from CATEGORY_COLORS map)', () => {
    const [def] = mapGqlCatalogToReportDefinitions([rowFull]);
    expect(def.category).toBeDefined();
    expect(def.category?.color).toBe('#f97316');
    expect(def.category?.name).toBe('Ventas');
  });

  it('maps optional owner and updateFrequency when present', () => {
    const [def] = mapGqlCatalogToReportDefinitions([rowFull]);
    expect(def.owner).toBe('Equipo Comercial');
    expect(def.updateFrequency).toBe('Diario');
  });

  it('maps null owner to undefined', () => {
    const [def] = mapGqlCatalogToReportDefinitions([rowMinimal]);
    expect(def.owner).toBeUndefined();
  });

  it('maps null updateFrequency to undefined', () => {
    const [def] = mapGqlCatalogToReportDefinitions([rowMinimal]);
    expect(def.updateFrequency).toBeUndefined();
  });

  it('maps lastRunAt when present', () => {
    const [def] = mapGqlCatalogToReportDefinitions([rowFull]);
    expect(def.lastRunAt).toBe('2026-06-28T10:00:00.000Z');
  });

  it('maps null lastRunAt to undefined', () => {
    const [def] = mapGqlCatalogToReportDefinitions([rowMinimal]);
    expect(def.lastRunAt).toBeUndefined();
  });

  it('maps lastRowCount when present', () => {
    const [def] = mapGqlCatalogToReportDefinitions([rowFull]);
    expect(def.lastRowCount).toBe(42);
  });

  it('maps null lastRowCount to undefined', () => {
    const [def] = mapGqlCatalogToReportDefinitions([rowMinimal]);
    expect(def.lastRowCount).toBeUndefined();
  });

  it('maps resultMode from the wire (D8) — not hardcoded', () => {
    const [defServer, defClient] = mapGqlCatalogToReportDefinitions([rowFull, rowMinimal]);
    expect(defServer.resultMode).toBe('server');
    expect(defClient.resultMode).toBe('client');
  });

  it("F3 (gate finding): does NOT default resultMode to 'client' when the wire value is missing", () => {
    // The OLD `row.resultMode === 'server' ? 'server' : 'client'` silently normalizes
    // ANY non-'server' value — including a missing one — to 'client'. This fails today
    // (the mapped value is 'client') and passes once the net is removed (pass-through).
    const rowWithoutResultMode = {
      ...rowMinimal,
      resultMode: undefined as unknown as GqlCatalogReport['resultMode'],
    };
    const [def] = mapGqlCatalogToReportDefinitions([rowWithoutResultMode]);
    expect(def.resultMode).toBeUndefined();
  });

  it('maps filterDescriptors from the wire (D8)', () => {
    const [def] = mapGqlCatalogToReportDefinitions([rowFull]);
    expect(def.filterDescriptors).toEqual([
      { id: 'period', label: 'Periodo', widget: 'dateRange', operators: ['within'] },
    ]);
  });

  it('maps an empty filterDescriptors array when the cube declares none', () => {
    const [def] = mapGqlCatalogToReportDefinitions([rowMinimal]);
    expect(def.filterDescriptors).toEqual([]);
  });

  it('always sets columns to an empty array (derived at runtime from the execution result)', () => {
    const [defFull, defMinimal] = mapGqlCatalogToReportDefinitions([rowFull, rowMinimal]);
    expect(defFull.columns).toEqual([]);
    expect(defMinimal.columns).toEqual([]);
  });

  it('returns empty array for empty input', () => {
    expect(mapGqlCatalogToReportDefinitions([])).toEqual([]);
  });

  it('maps a row with category: null without throwing and yields undefined category', () => {
    // When the category relation is null (soft-deleted category), the mapper must not
    // dereference null.id / null.name / null.color — doing so would throw a TypeError
    // and crash the entire catalog mapping for all reports.
    expect(() => mapGqlCatalogToReportDefinitions([rowNullCategory])).not.toThrow();
    const [def] = mapGqlCatalogToReportDefinitions([rowNullCategory]);
    expect(def.category).toBeUndefined();
  });

  it('sets isFavorite=true when favorites array is non-empty', () => {
    const [def] = mapGqlCatalogToReportDefinitions([rowFavorited]);
    expect(def.isFavorite).toBe(true);
  });

  it('sets isFavorite=false when favorites array is empty', () => {
    const [def] = mapGqlCatalogToReportDefinitions([rowFull]);
    expect(def.isFavorite).toBe(false);
  });

  it('sets isFavorite=false when favorites is null', () => {
    const [def] = mapGqlCatalogToReportDefinitions([rowMinimal]);
    expect(def.isFavorite).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// extractFavoriteIds
// ---------------------------------------------------------------------------

describe('extractFavoriteIds', () => {
  it('returns a Set with the ids of all favorited reports', () => {
    const result = extractFavoriteIds([rowFavorited, rowFull]);
    expect(result.has('uuid-003')).toBe(true);
  });

  it('does NOT include non-favorited report ids', () => {
    const result = extractFavoriteIds([rowFavorited, rowFull]);
    expect(result.has('uuid-001')).toBe(false);
  });

  it('returns an empty Set when no reports are favorited', () => {
    const result = extractFavoriteIds([rowFull, rowMinimal]);
    expect(result.size).toBe(0);
  });

  it('returns an empty Set for empty input', () => {
    const result = extractFavoriteIds([]);
    expect(result.size).toBe(0);
  });

  it('handles null favorites gracefully', () => {
    const result = extractFavoriteIds([rowMinimal]);
    expect(result.size).toBe(0);
  });
});
