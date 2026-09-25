/**
 * Unit tests for execute-report.mappers.ts — execution BY REPORT INSTANCE
 * (design D2/D3). No Angular, no Apollo.
 */
import type { ReportDefinition } from '@aurora';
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
});
