import type { ReportCube, ReportSelection } from './report-cube.types.js';
import { validateReportSelection } from './report-selection.validator.js';

// ---------------------------------------------------------------------------
// Fixture cube
// ---------------------------------------------------------------------------

const cube: ReportCube = {
  key: 'test.sales',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [
    { key: 'status', expression: 'o.status', tableAlias: 'orders' },
    { key: 'region', expression: 'o.region', tableAlias: 'orders' },
  ],
  measures: [
    {
      kind: 'aggregate',
      key: 'total_amount',
      expression: 'o.amount',
      tableAlias: 'orders',
      aggregateFunction: 'SUM',
    },
    {
      kind: 'aggregate',
      key: 'order_count',
      expression: '*',
      tableAlias: 'orders',
      aggregateFunction: 'COUNT',
    },
  ],
  filters: [
    {
      key: 'period',
      label: 'Periodo',
      widget: 'dateRange',
      operators: ['within'],
      target: { kind: 'interval', startSql: 'o.start_at', endSql: 'o.end_at' },
    },
  ],
  tenantColumns: {
    orders: { column: 'tenant_id', isArray: false },
  },
  systemReports: [
    { name: 'Test report', selection: { dimensions: ['status'], measures: ['total_amount'] } },
  ],
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('validateReportSelection', () => {
  describe('Scenario: Selection with unknown dimension is rejected', () => {
    it('throws naming the offending dimension field', () => {
      const selection: ReportSelection = {
        dimensions: ['status', 'unknown_dim'],
        measures: ['total_amount'],
      };

      expect(() => validateReportSelection(cube, selection)).toThrow('unknown_dim');
    });
  });

  describe('Scenario: Selection with unknown measure is rejected', () => {
    it('throws naming the offending measure field', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['total_amount', 'ghost_measure'],
      };

      expect(() => validateReportSelection(cube, selection)).toThrow('ghost_measure');
    });
  });

  describe('Scenario: Selection with unknown filter field is rejected', () => {
    it('throws naming the offending filter field when it is neither a dimension, a measure, nor a declared filter', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['total_amount'],
        filters: [{ id: 'secret_col', operator: 'eq', value: { text: 'foo' } }],
      };

      expect(() => validateReportSelection(cube, selection)).toThrow('secret_col');
    });
  });

  describe('Scenario: Selection with unknown sort field is rejected', () => {
    it('throws naming the offending sort field', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['total_amount'],
        sort: [{ id: 'injected_col', desc: false }],
      };

      expect(() => validateReportSelection(cube, selection)).toThrow('injected_col');
    });
  });

  describe('Scenario: Selection with all fields in whitelist is accepted', () => {
    it('does not throw when every dimension, measure, filter, and sort field is in the cube whitelist', () => {
      const selection: ReportSelection = {
        dimensions: ['status', 'region'],
        measures: ['total_amount', 'order_count'],
        filters: [
          { id: 'status', operator: 'eq', value: { text: 'active' } },
          { id: 'total_amount', operator: 'gte', value: { number: 100 } },
        ],
        sort: [{ id: 'region', desc: false }],
      };

      expect(() => validateReportSelection(cube, selection)).not.toThrow();
    });

    it('does not throw for an empty dimensions / measures selection (used for COUNT-only reports)', () => {
      const selection: ReportSelection = {
        dimensions: [],
        measures: ['order_count'],
      };

      expect(() => validateReportSelection(cube, selection)).not.toThrow();
    });
  });

  describe('Scenario: Filter on a declared filter key is accepted', () => {
    it('accepts a within filter targeting a declared filter key', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['total_amount'],
        filters: [
          {
            id: 'period',
            operator: 'within',
            value: { from: '2026-09-01T00:00:00.000Z', to: '2026-09-08T00:00:00.000Z' },
          },
        ],
      };

      expect(() => validateReportSelection(cube, selection)).not.toThrow();
    });
  });

  describe('Scenario: Operator not allowed for the target is rejected', () => {
    it('throws naming the filter id and the operator when a dimension filter uses gte', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['total_amount'],
        filters: [{ id: 'status', operator: 'gte', value: { number: 1 } }],
      };

      expect(() => validateReportSelection(cube, selection)).toThrow(/status/);
      expect(() => validateReportSelection(cube, selection)).toThrow(/gte/);
    });

    it('throws when a measure filter uses eq', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['total_amount'],
        filters: [{ id: 'total_amount', operator: 'eq', value: { number: 1 } }],
      };

      expect(() => validateReportSelection(cube, selection)).toThrow(/total_amount/);
    });

    it('throws when a declared filter uses an operator outside its declared list', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['total_amount'],
        filters: [{ id: 'period', operator: 'eq', value: { text: 'x' } }],
      };

      expect(() => validateReportSelection(cube, selection)).toThrow(/period/);
    });
  });

  describe('Scenario: Invalid value for the operator is rejected', () => {
    it('throws naming the filter id when a within filter carries a date-only from', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['total_amount'],
        filters: [
          { id: 'period', operator: 'within', value: { from: '2026-09-01', to: '2026-09-08' } },
        ],
      };

      expect(() => validateReportSelection(cube, selection)).toThrow(/period/);
    });
  });

  describe('Scenario: Duplicate filter ids are rejected', () => {
    it('throws naming the duplicated id', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['total_amount'],
        filters: [
          { id: 'status', operator: 'eq', value: { text: 'a' } },
          { id: 'status', operator: 'eq', value: { text: 'b' } },
        ],
      };

      expect(() => validateReportSelection(cube, selection)).toThrow(/status/);
    });
  });

  describe('Scenario: Sort on an unselected dimension is rejected', () => {
    it('throws naming the sort id when the dimension is not in selection.dimensions', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['total_amount'],
        sort: [{ id: 'region', desc: false }],
      };

      expect(() => validateReportSelection(cube, selection)).toThrow(/region/);
    });
  });

  describe('Scenario: Sort on an unselected measure is accepted', () => {
    it('does not throw when the sort id is a measure key regardless of selection.measures', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['total_amount'],
        sort: [{ id: 'order_count', desc: true }],
      };

      expect(() => validateReportSelection(cube, selection)).not.toThrow();
    });
  });
});
