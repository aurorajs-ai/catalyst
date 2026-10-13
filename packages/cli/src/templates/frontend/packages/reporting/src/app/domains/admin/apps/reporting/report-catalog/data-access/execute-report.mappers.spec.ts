/**
 * Unit tests for execute-report.mappers.ts — execution BY REPORT INSTANCE
 * (design D2/D3). No Angular, no Apollo.
 */
import type { ExecuteReportResultFE, ReportDefinition } from '@aurora';
import { ReportingReportFilterOperatorEnum } from '@src/src/app/aurora.types';
import { describe, expect, it } from 'vitest';
import { buildExecuteReportPayload, mapGqlResultToFE } from './execute-report.mappers';

const baseReport: ReportDefinition = {
  id: 'rep-001',
  definitionKey: 'reporting.pilot',
  name: 'Pilot Report',
  description: 'Test',
  category: { id: 'cat-1', name: 'Ventas', color: '#f97316' },
  resultMode: 'client',
  columns: [
    { key: 'region', role: 'dimension', label: 'Región' },
    { key: 'total', role: 'measure', label: 'Total', unit: '€' },
  ],
};

describe('mapGqlResultToFE', () => {
  it('maps a normal result', () => {
    const raw = {
      tooLarge: null,
      columns: [{ key: 'region', label: 'Región', type: 'dimension', unit: null }],
      rows: [['Norte']],
      meta: { total: 2, mode: 'client' },
    };
    const fe = mapGqlResultToFE(raw);
    expect(fe).toMatchObject({ meta: { total: 2, mode: 'client' } });
  });

  it('maps the tooLarge sentinel', () => {
    const fe = mapGqlResultToFE({ tooLarge: true, columns: null, rows: null, meta: null });
    expect(fe).toEqual({ tooLarge: true, columns: [], rows: [], meta: { total: null } });
  });

  it('maps null unit to undefined (not null)', () => {
    const raw = {
      tooLarge: null,
      columns: [{ key: 'total', label: 'Total', type: 'measure', unit: null }],
      rows: [],
      meta: { total: 0, mode: 'client' },
    };
    const fe = mapGqlResultToFE(raw);
    expect(fe.columns[0].unit).toBeUndefined();
    expect('unit' in fe.columns[0] ? fe.columns[0].unit : undefined).not.toBeNull();
  });

  it('maps a present unit through unchanged', () => {
    const raw = {
      tooLarge: null,
      columns: [{ key: 'total', label: 'Total', type: 'measure', unit: '€' }],
      rows: [],
      meta: { total: 0, mode: 'client' },
    };
    const fe = mapGqlResultToFE(raw);
    expect(fe.columns[0].unit).toBe('€');
  });

  it('maps null label to undefined (not null)', () => {
    const raw = {
      tooLarge: null,
      columns: [{ key: 'region', label: null, type: 'dimension', unit: null }],
      rows: [],
      meta: { total: 0, mode: 'client' },
    };
    const fe = mapGqlResultToFE(raw);
    expect(fe.columns[0].label).toBeUndefined();
  });

  it('maps type "dimension" to role "dimension"', () => {
    const raw = {
      tooLarge: null,
      columns: [{ key: 'region', label: 'Región', type: 'dimension', unit: null }],
      rows: [],
      meta: { total: 0, mode: 'client' },
    };
    const fe = mapGqlResultToFE(raw);
    expect(fe.columns[0].role).toBe('dimension');
  });

  it('maps type "measure" to role "measure"', () => {
    const raw = {
      tooLarge: null,
      columns: [{ key: 'total', label: 'Total', type: 'measure', unit: null }],
      rows: [],
      meta: { total: 0, mode: 'client' },
    };
    const fe = mapGqlResultToFE(raw);
    expect(fe.columns[0].role).toBe('measure');
  });

  it('passes display through unchanged when present', () => {
    const display = { columnType: 'NUMBER' as const, size: 160 };
    const raw = {
      tooLarge: null,
      columns: [{ key: 'total', label: 'Total', type: 'measure', unit: null, display }],
      rows: [],
      meta: { total: 0, mode: 'client' },
    };
    const fe = mapGqlResultToFE(raw);
    expect(fe.columns[0].display).toEqual(display);
  });

  it('omits display when absent (not set to null/undefined explicitly)', () => {
    const raw = {
      tooLarge: null,
      columns: [{ key: 'total', label: 'Total', type: 'measure', unit: null, display: null }],
      rows: [],
      meta: { total: 0, mode: 'client' },
    };
    const fe = mapGqlResultToFE(raw);
    expect(fe.columns[0].display).toBeUndefined();
  });

  it('maps server-mode meta with a numeric total', () => {
    const raw = {
      tooLarge: null,
      columns: [],
      rows: [],
      meta: { total: 137, mode: 'server' },
    };
    const fe = mapGqlResultToFE(raw);
    expect(fe.meta).toEqual({ total: 137, mode: 'server' });
  });

  it('maps a null meta.total to null (client mode: total is unknown)', () => {
    const raw = {
      tooLarge: null,
      columns: [],
      rows: [],
      meta: { total: null, mode: 'client' },
    };
    const fe = mapGqlResultToFE(raw);
    expect(fe.meta.total).toBeNull();
  });

  it('any mode other than "server" normalizes to "client" (not passed through verbatim)', () => {
    const raw = {
      tooLarge: null,
      columns: [],
      rows: [],
      // A garbage/unexpected value, not 'client' itself — proves the mapper
      // normalizes via `=== 'server' ? 'server' : 'client'`, not a straight passthrough.
      meta: { total: 0, mode: 'unexpected-value' },
    };
    const fe = mapGqlResultToFE(raw) as ExecuteReportResultFE;
    expect(fe.meta.mode).toBe('client');
  });
});

describe('buildExecuteReportPayload', () => {
  it('is keyed by reportId, not definitionKey/selection', () => {
    const payload = buildExecuteReportPayload(baseReport, {});
    expect(payload.reportId).toBe('rep-001');
    expect(payload).not.toHaveProperty('definitionKey');
    expect(payload).not.toHaveProperty('selection');
  });

  it('maps a ReportFilter[] to the generated enum operator', () => {
    const payload = buildExecuteReportPayload(baseReport, {
      filters: [{ id: 'is_active', operator: 'eq', value: { boolean: true } }],
    });

    expect(payload.filters).toEqual([
      { id: 'is_active', operator: ReportingReportFilterOperatorEnum.eq, value: { boolean: true } },
    ]);
  });

  it('maps the within operator to the generated enum with from/to', () => {
    const payload = buildExecuteReportPayload(baseReport, {
      filters: [
        {
          id: 'period',
          operator: 'within',
          value: { from: '2026-09-01T00:00:00.000Z', to: '2026-09-08T00:00:00.000Z' },
        },
      ],
    });

    expect(payload.filters?.[0].operator).toBe(ReportingReportFilterOperatorEnum.within);
  });

  it('forwards sort and pagination unchanged', () => {
    const payload = buildExecuteReportPayload(baseReport, {
      sort: [{ id: 'total', desc: true }],
      pagination: { page: 2, pageSize: 25 },
    });

    expect(payload.sort).toEqual([{ id: 'total', desc: true }]);
    expect(payload.pagination).toEqual({ page: 2, pageSize: 25 });
  });

  it('leaves filters/sort/pagination undefined when not provided', () => {
    const payload = buildExecuteReportPayload(baseReport, {});
    expect(payload.filters).toBeUndefined();
    expect(payload.sort).toBeUndefined();
    expect(payload.pagination).toBeUndefined();
  });

  it('accepts a bare { id } input — the parameter is narrowed to Pick<ReportDefinition, "id">, no cast (task 4.1)', () => {
    // A report-widget probe execution (task 4.2) only ever has the stored reportId, never a
    // full ReportDefinition. If this ever regresses to requiring the whole entity, TypeScript
    // rejects this literal (missing name/columns/... properties) before the assertion runs.
    const payload = buildExecuteReportPayload({ id: 'rep-999' }, {});
    expect(payload.reportId).toBe('rep-999');
  });
});
