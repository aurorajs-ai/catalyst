/**
 * Unit tests for execute-report.fetcher.ts
 *
 * What is tested here (no live server, no Angular injection context):
 *   - mapGqlResultToFE: converts backend GqlReportResult → ReportResultFE
 *   - buildExecuteReportPayload: translates ReportDefinition + ExecuteReportParams
 *       → GqlExecuteReportPayload (V2 shape — NO id field, NO id sentinel)
 *
 * What is DEFERRED to a live-env smoke test:
 *   - makeExecuteReportFn (requires inject(Apollo) → needs running Angular app + GraphQL server)
 *   - The actual network call and HTTP 200 shape from the real backend
 *
 * V2 contract (ReportingExecuteReportInput):
 *   { definitionKey: String!, selection: JSON!, params?: JSON,
 *     pagination?: JSON, sort?: JSON, filters?: JSON }
 * No `id` field. Any regression back to the V1 id-sentinel will fail these tests.
 */

import { describe, expect, it } from 'vitest';
import type { ReportDefinition } from '../../../../../../../@aurora/report-viewer/report-viewer.types';
import {
  buildExecuteReportPayload,
  mapGqlResultToFE,
  type GqlExecuteReportPayload,
} from './execute-report.mappers';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const baseReport: ReportDefinition = {
  id: 'rep-001',
  definitionKey: 'reporting.pilot',
  name: 'Pilot Report',
  description: 'Test',
  category: 'Ventas',
  resultMode: 'client',
  columns: [
    { key: 'region', role: 'dimension', label: 'Región' },
    { key: 'total', role: 'measure', label: 'Total', unit: '€' },
  ],
  selection: {
    dimensions: ['region'],
    measures: ['total'],
  },
};

const rawNormal = {
  tooLarge: null,
  columns: [
    { key: 'region', label: 'Región', type: 'dimension', unit: null },
    { key: 'total', label: 'Total', type: 'measure', unit: '€' },
  ],
  rows: [
    ['Norte', 1000],
    ['Sur', 2000],
  ],
  meta: { total: 2, mode: 'client' },
};

const rawTooLarge = {
  tooLarge: true as const,
  columns: null,
  rows: null,
  meta: null,
};

// ---------------------------------------------------------------------------
// mapGqlResultToFE
// ---------------------------------------------------------------------------

describe('mapGqlResultToFE', () => {
  describe('normal result', () => {
    it('maps dimension columns with role=dimension', () => {
      const fe = mapGqlResultToFE(rawNormal);
      expect(fe).not.toHaveProperty('tooLarge');
      const result = fe as ReturnType<typeof mapGqlResultToFE> & { columns: unknown[] };
      expect(result.columns[0]).toMatchObject({
        key: 'region',
        role: 'dimension',
        label: 'Región',
      });
    });

    it('maps measure columns with role=measure and preserves unit', () => {
      const fe = mapGqlResultToFE(rawNormal);
      const result = fe as ReturnType<typeof mapGqlResultToFE> & { columns: unknown[] };
      expect(result.columns[1]).toMatchObject({
        key: 'total',
        role: 'measure',
        label: 'Total',
        unit: '€',
      });
    });

    it('passes rows through unchanged', () => {
      const fe = mapGqlResultToFE(rawNormal);
      const result = fe as ReturnType<typeof mapGqlResultToFE> & { rows: unknown[][] };
      expect(result.rows).toEqual([
        ['Norte', 1000],
        ['Sur', 2000],
      ]);
    });

    it('maps meta.total and meta.mode correctly', () => {
      const fe = mapGqlResultToFE(rawNormal);
      const result = fe as ReturnType<typeof mapGqlResultToFE> & {
        meta: { total: number | null; mode: string };
      };
      expect(result.meta).toEqual({ total: 2, mode: 'client' });
    });

    it('maps server mode correctly', () => {
      const raw = { ...rawNormal, meta: { total: 100, mode: 'server' } };
      const fe = mapGqlResultToFE(raw);
      const result = fe as ReturnType<typeof mapGqlResultToFE> & {
        meta: { total: number | null; mode: string };
      };
      expect(result.meta.mode).toBe('server');
      expect(result.meta.total).toBe(100);
    });

    it('converts null unit to undefined on column meta', () => {
      const raw = {
        ...rawNormal,
        columns: [{ key: 'x', label: 'X', type: 'dimension', unit: null }],
      };
      const fe = mapGqlResultToFE(raw);
      const result = fe as ReturnType<typeof mapGqlResultToFE> & {
        columns: Array<{ unit?: string }>;
      };
      expect(result.columns[0].unit).toBeUndefined();
    });

    it('converts null label to undefined on column meta', () => {
      const raw = {
        ...rawNormal,
        columns: [{ key: 'y', label: null, type: 'measure', unit: null }],
      };
      const fe = mapGqlResultToFE(raw);
      const result = fe as ReturnType<typeof mapGqlResultToFE> & {
        columns: Array<{ label?: string }>;
      };
      expect(result.columns[0].label).toBeUndefined();
    });

    it('handles null meta.total (client mode)', () => {
      const raw = { ...rawNormal, meta: { total: null, mode: 'client' } };
      const fe = mapGqlResultToFE(raw);
      const result = fe as ReturnType<typeof mapGqlResultToFE> & { meta: { total: number | null } };
      expect(result.meta.total).toBeNull();
    });
  });

  describe('too-large result', () => {
    it('returns the tooLarge sentinel shape', () => {
      const fe = mapGqlResultToFE(rawTooLarge);
      expect(fe).toEqual({
        tooLarge: true,
        columns: [],
        rows: [],
        meta: { total: null },
      });
    });

    it('returned tooLarge value is strictly true', () => {
      const fe = mapGqlResultToFE(rawTooLarge);
      // isTooLargeResult checks `=== true`
      expect((fe as { tooLarge?: boolean }).tooLarge).toBe(true);
    });
  });
});

// ---------------------------------------------------------------------------
// buildExecuteReportPayload — V2 shape (NO id sentinel)
// ---------------------------------------------------------------------------

describe('buildExecuteReportPayload', () => {
  // --- V2 regression guard: id must NOT be present ---------------------------

  it('does NOT include an id field (V1 sentinel was removed)', () => {
    const payload = buildExecuteReportPayload(baseReport, {});
    expect(payload).not.toHaveProperty('id');
  });

  it('payload type does not carry id (TypeScript structural guard)', () => {
    const payload: GqlExecuteReportPayload = buildExecuteReportPayload(baseReport, {});
    // GqlExecuteReportPayload no longer declares `id`; if `id` were re-added
    // this cast would still succeed at runtime — the key-presence test above
    // is the authoritative runtime guard.
    expect(Object.keys(payload)).not.toContain('id');
  });

  // --- Required V2 fields ----------------------------------------------------

  it('sets definitionKey from report.definitionKey', () => {
    const payload = buildExecuteReportPayload(baseReport, {});
    expect(payload.definitionKey).toBe('reporting.pilot');
  });

  it('extracts dimensions and measures from report.selection', () => {
    const payload = buildExecuteReportPayload(baseReport, {});
    expect(payload.selection.dimensions).toEqual(['region']);
    expect(payload.selection.measures).toEqual(['total']);
  });

  it('falls back to empty arrays when report.selection is absent', () => {
    const report: ReportDefinition = { ...baseReport, selection: undefined };
    const payload = buildExecuteReportPayload(report, {});
    expect(payload.selection.dimensions).toEqual([]);
    expect(payload.selection.measures).toEqual([]);
  });

  // --- Optional V2 fields from params ----------------------------------------

  it('forwards pagination from params', () => {
    const payload = buildExecuteReportPayload(baseReport, {
      pagination: { page: 2, pageSize: 50 },
    });
    expect(payload.pagination).toEqual({ page: 2, pageSize: 50 });
  });

  it('forwards sort from params', () => {
    const payload = buildExecuteReportPayload(baseReport, {
      sort: [{ id: 'total', desc: true }],
    });
    expect(payload.sort).toEqual([{ id: 'total', desc: true }]);
  });

  it('forwards filters from params', () => {
    const payload = buildExecuteReportPayload(baseReport, {
      filters: { region: 'Norte' },
    });
    expect(payload.filters).toEqual({ region: 'Norte' });
  });

  it('leaves pagination/sort/filters undefined when not provided', () => {
    const payload: GqlExecuteReportPayload = buildExecuteReportPayload(baseReport, {});
    expect(payload.pagination).toBeUndefined();
    expect(payload.sort).toBeUndefined();
    expect(payload.filters).toBeUndefined();
  });

  // --- Complete V2 payload shape ---------------------------------------------

  it('emits the full V2 payload shape with all optional params', () => {
    const payload = buildExecuteReportPayload(baseReport, {
      pagination: { page: 1, pageSize: 25 },
      sort: [{ id: 'region', desc: false }],
      filters: { category: 'Sales' },
    });

    expect(payload).toMatchObject({
      definitionKey: 'reporting.pilot',
      selection: {
        dimensions: ['region'],
        measures: ['total'],
      },
      pagination: { page: 1, pageSize: 25 },
      sort: [{ id: 'region', desc: false }],
      filters: { category: 'Sales' },
    });

    // Confirm id is still absent even with all optional fields present
    expect(payload).not.toHaveProperty('id');
  });

  it('emits a minimal V2 payload (only definitionKey + selection)', () => {
    const payload = buildExecuteReportPayload(baseReport, {});

    expect(Object.keys(payload)).toEqual(expect.arrayContaining(['definitionKey', 'selection']));
    expect(payload).not.toHaveProperty('id');
  });
});
