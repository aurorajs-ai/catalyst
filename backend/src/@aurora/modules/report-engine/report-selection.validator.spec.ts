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
    { key: 'total_amount', expression: 'o.amount', tableAlias: 'orders', aggregateFunction: 'SUM' },
    { key: 'order_count', expression: '*', tableAlias: 'orders', aggregateFunction: 'COUNT' },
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
    it('throws naming the offending filter field when it is neither a dimension nor a measure', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['total_amount'],
        filters: [{ id: 'secret_col', value: 'foo' }],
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
          { id: 'status', value: 'active' },
          { id: 'total_amount', value: 100 },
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
});
