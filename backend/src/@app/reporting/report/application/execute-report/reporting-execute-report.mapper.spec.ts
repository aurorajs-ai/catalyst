/**
 * Unit tests for toExecuteReportInput — maps the GraphQL/REST wire input
 * (ReportingExecuteReportInput, enum operator) onto the engine's ExecuteReportInput
 * (ReportFilterOperator literal). HR-ACL-001: one explicit mapper, no double cast.
 */
import { ReportingReportFilterOperatorEnum } from '@api/graphql.js';
import { REPORT_FILTER_OPERATORS } from '@aurora/modules/index.js';

import { toExecuteReportInput } from './reporting-execute-report.mapper.js';

describe('toExecuteReportInput', () => {
  it('maps reportId verbatim', () => {
    const result = toExecuteReportInput({ reportId: 'report-uuid-1' });
    expect(result.reportId).toBe('report-uuid-1');
  });

  it('maps the eq operator enum to the engine literal "eq"', () => {
    const result = toExecuteReportInput({
      reportId: 'r1',
      filters: [
        {
          id: 'is_active',
          operator: ReportingReportFilterOperatorEnum.eq,
          value: { boolean: true },
        },
      ],
    });

    expect(result.filters?.[0]).toEqual({
      id: 'is_active',
      operator: 'eq',
      value: { boolean: true },
    });
  });

  it('maps the within operator enum to the engine literal "within" with from/to', () => {
    const result = toExecuteReportInput({
      reportId: 'r1',
      filters: [
        {
          id: 'period',
          operator: ReportingReportFilterOperatorEnum.within,
          value: { from: '2026-09-01T00:00:00.000Z', to: '2026-09-08T00:00:00.000Z' },
        },
      ],
    });

    expect(result.filters?.[0].operator).toBe('within');
    expect(result.filters?.[0].value).toEqual({
      from: '2026-09-01T00:00:00.000Z',
      to: '2026-09-08T00:00:00.000Z',
    });
  });

  it('maps sort and pagination through unchanged', () => {
    const result = toExecuteReportInput({
      reportId: 'r1',
      sort: [{ id: 'total_accounts', desc: true }],
      pagination: { page: 2, pageSize: 25 },
    });

    expect(result.sort).toEqual([{ id: 'total_accounts', desc: true }]);
    expect(result.pagination).toEqual({ page: 2, pageSize: 25 });
  });

  it('F1 (gate finding): a within filter value carries ONLY {from, to} — no stray undefined keys', () => {
    const result = toExecuteReportInput({
      reportId: 'r1',
      filters: [
        {
          id: 'period',
          operator: ReportingReportFilterOperatorEnum.within,
          value: { from: '2026-09-01T00:00:00.000Z', to: '2026-09-08T00:00:00.000Z' },
        },
      ],
    });

    // toEqual ignores undefined-valued keys and would hide the bug (F1) — toStrictEqual
    // fails if the mapper still writes text/number/boolean: undefined alongside from/to.
    expect(result.filters?.[0].value).toStrictEqual({
      from: '2026-09-01T00:00:00.000Z',
      to: '2026-09-08T00:00:00.000Z',
    });
    expect(Object.keys(result.filters![0].value)).toEqual(['from', 'to']);

    // The real assertValue relies on Object.keys to detect "unexpected" fields — a value
    // still carrying text/number/boolean: undefined fails it even though those are undefined.
    expect(() =>
      REPORT_FILTER_OPERATORS.within.assertValue(result.filters![0].value, {
        cubeKey: 'test-cube',
        filterId: 'period',
      }),
    ).not.toThrow();
  });

  it('F1 (gate finding): an eq filter value carries ONLY {boolean} — no stray undefined keys', () => {
    const result = toExecuteReportInput({
      reportId: 'r1',
      filters: [
        {
          id: 'is_active',
          operator: ReportingReportFilterOperatorEnum.eq,
          value: { boolean: true },
        },
      ],
    });

    expect(result.filters?.[0].value).toStrictEqual({ boolean: true });
    expect(Object.keys(result.filters![0].value)).toEqual(['boolean']);
  });

  it('leaves filters/sort/pagination undefined when absent from the wire payload', () => {
    const result = toExecuteReportInput({ reportId: 'r1' });

    expect(result.filters).toBeUndefined();
    expect(result.sort).toBeUndefined();
    expect(result.pagination).toBeUndefined();
  });
});
