import type { ReportCube, ReportFilter } from './report-cube.types.js';
import { compileReportFilters } from './report-filter.compiler.js';

const cube: ReportCube = {
  key: 'test.compiler',
  resultMode: 'client',
  primaryTableAlias: 'evt',
  primaryTableSql: 'production_event evt',
  dimensions: [{ key: 'status', expression: 'evt.status', tableAlias: 'evt' }],
  measures: [
    {
      kind: 'aggregate',
      key: 'kilos',
      expression: 'evt.weight',
      tableAlias: 'evt',
      aggregateFunction: 'SUM',
    },
  ],
  filters: [
    {
      key: 'period',
      label: 'Periodo',
      widget: 'dateRange',
      operators: ['within'],
      target: { kind: 'interval', startSql: 'evt.start_at', endSql: 'evt.end_at' },
    },
  ],
  tenantColumns: {},
  systemReports: [
    { name: 'Test', selection: { dimensions: ['status'], measures: ['kilos'] } },
  ],
};

describe('compileReportFilters', () => {
  it('compiles a dimension filter into where', () => {
    const filters: ReportFilter[] = [{ id: 'status', operator: 'eq', value: { text: 'active' } }];

    const result = compileReportFilters(cube, filters);

    expect(result.where).toHaveLength(1);
    expect(result.where[0]).toContain('evt.status');
    expect(result.having).toHaveLength(0);
  });

  it('compiles a dimension filter into where even when the dimension is unselected', () => {
    // compileReportFilters does not know the caller's `selection` — it compiles
    // whatever filters are handed to it, which is exactly the "applies whether or
    // not the dimension is in the selection" spec requirement.
    const filters: ReportFilter[] = [{ id: 'status', operator: 'eq', value: { text: 'closed' } }];

    const result = compileReportFilters(cube, filters);

    expect(result.where).toHaveLength(1);
  });

  it('compiles a declared filter into where with its interval predicate', () => {
    const filters: ReportFilter[] = [
      {
        id: 'period',
        operator: 'within',
        value: { from: '2026-09-01T00:00:00.000Z', to: '2026-09-08T00:00:00.000Z' },
      },
    ];

    const result = compileReportFilters(cube, filters);

    expect(result.where).toHaveLength(1);
    expect(result.where[0]).toContain('evt.start_at');
    expect(result.where[0]).toContain('evt.end_at');
    expect(result.having).toHaveLength(0);
  });

  it('compiles a measure filter into having with the compiled measure expression', () => {
    const filters: ReportFilter[] = [{ id: 'kilos', operator: 'gte', value: { number: 100 } }];

    const result = compileReportFilters(cube, filters);

    expect(result.having).toHaveLength(1);
    expect(result.having[0]).toContain('SUM(evt.weight)');
    expect(result.where).toHaveLength(0);
  });

  it('produces unique bind keys per filter position', () => {
    const filters: ReportFilter[] = [
      { id: 'status', operator: 'eq', value: { text: 'active' } },
      { id: 'kilos', operator: 'gte', value: { number: 100 } },
    ];

    const result = compileReportFilters(cube, filters);

    const bindKeys = Object.keys(result.binds);
    expect(new Set(bindKeys).size).toBe(bindKeys.length);
    expect(bindKeys).toHaveLength(2);
  });

  it('produces distinct _from/_to bind keys for a within filter alongside other filters', () => {
    const filters: ReportFilter[] = [
      { id: 'status', operator: 'eq', value: { text: 'active' } },
      {
        id: 'period',
        operator: 'within',
        value: { from: '2026-09-01T00:00:00.000Z', to: '2026-09-08T00:00:00.000Z' },
      },
    ];

    const result = compileReportFilters(cube, filters);

    expect(Object.keys(result.binds)).toHaveLength(3);
  });
});
