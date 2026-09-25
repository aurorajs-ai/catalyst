import { checkCardinality } from './report-cardinality.guard.js';
import type { ReportCube, ReportSelection } from './report-cube.types.js';

// ---------------------------------------------------------------------------
// Fixture cubes
// ---------------------------------------------------------------------------

/**
 * Cube with a many-cardinality join:
 * orders → order_items (one-to-many: each order has multiple items).
 * A SUM on orders.amount through this join would fan out (each amount counted N times).
 */
const cubeWithManyJoin: ReportCube = {
  key: 'test.fanout',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [
    { key: 'status', expression: 'o.status', tableAlias: 'orders' },
    { key: 'item_name', expression: 'oi.name', tableAlias: 'order_items' },
  ],
  measures: [
    // SUM on the primary (orders) table — UNSAFE through a many join
    {
      kind: 'aggregate',
      key: 'total_amount',
      expression: 'o.amount',
      tableAlias: 'orders',
      aggregateFunction: 'SUM',
    },
    // COUNT(*) — safe regardless (counts rows, not sums a value that fans out)
    {
      kind: 'aggregate',
      key: 'item_count',
      expression: '*',
      tableAlias: 'order_items',
      aggregateFunction: 'COUNT',
    },
    // SUM on the many-join table's OWN column — safe with only ONE many-join:
    // each order_items row appears exactly once, so summing its own value does
    // not fan out (pilot shape — see cross fan-out scenario below for 2+ joins).
    {
      kind: 'aggregate',
      key: 'item_price_sum',
      expression: 'oi.price',
      tableAlias: 'order_items',
      aggregateFunction: 'SUM',
    },
  ],
  joins: [
    {
      tableAlias: 'order_items',
      sql: 'LEFT JOIN order_items oi ON oi.order_id = o.id',
      type: 'left',
      cardinality: 'many', // <-- multiplies rows!
    },
  ],
  tenantColumns: {
    orders: { column: 'tenant_id', isArray: false },
    order_items: { column: 'tenant_id', isArray: false },
  },
  systemReports: [
    { name: 'Test report', selection: { dimensions: ['status'], measures: ['item_count'] } },
  ],
};

/**
 * Same structure but the join is one-cardinality (each order has one account).
 * SUM on orders.amount is safe here.
 */
const cubeWithOneJoin: ReportCube = {
  key: 'test.safe-join',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'account_name', expression: 'a.name', tableAlias: 'accounts' }],
  measures: [
    {
      kind: 'aggregate',
      key: 'total_amount',
      expression: 'o.amount',
      tableAlias: 'orders',
      aggregateFunction: 'SUM',
    },
  ],
  joins: [
    {
      tableAlias: 'accounts',
      sql: 'LEFT JOIN accounts a ON a.id = o.account_id',
      type: 'left',
      cardinality: 'one', // does NOT multiply rows
    },
  ],
  tenantColumns: {
    orders: { column: 'tenant_id', isArray: false },
    accounts: { column: 'tenant_id', isArray: false },
  },
  systemReports: [
    {
      name: 'Test report',
      selection: { dimensions: ['account_name'], measures: ['total_amount'] },
    },
  ],
};

/**
 * Cube with primary `orders` + one-join `accounts` + many-join `order_items`.
 * SUM(accounts.revenue) is on a one-side table but fans out via the many-join.
 * The guard must catch this: D2 says ANY measure on a one-side table is unsafe
 * when the cube has at least one many-cardinality join.
 */
const cubeWithOneAndManyJoin: ReportCube = {
  key: 'test.one-and-many-join',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'status', expression: 'o.status', tableAlias: 'orders' }],
  measures: [
    // SUM on accounts (one-join side) — unsafe because order_items (many) multiplies rows
    {
      kind: 'aggregate',
      key: 'account_revenue',
      expression: 'a.revenue',
      tableAlias: 'accounts',
      aggregateFunction: 'SUM',
    },
  ],
  joins: [
    {
      tableAlias: 'accounts',
      sql: 'LEFT JOIN accounts a ON a.id = o.account_id',
      type: 'left',
      cardinality: 'one',
    },
    {
      tableAlias: 'order_items',
      sql: 'LEFT JOIN order_items oi ON oi.order_id = o.id',
      type: 'left',
      cardinality: 'many',
    },
  ],
  tenantColumns: {
    orders: { column: 'tenant_id', isArray: false },
    accounts: { column: 'tenant_id', isArray: false },
    order_items: { column: 'tenant_id', isArray: false },
  },
  systemReports: [
    { name: 'Test report', selection: { dimensions: ['status'], measures: ['account_revenue'] } },
  ],
};

/**
 * Cube with TWO many-cardinality joins (order_items and order_notes).
 * SUM(order_items.qty) is inflated by order_notes's fan-out (cross fan-out):
 * each order_items row gets multiplied once per order_notes row of the same
 * order, even though order_items is itself a many-join, not a one-side table.
 * The old guard only flagged one-side tables — it missed this cross fan-out.
 */
const cubeWithTwoManyJoins: ReportCube = {
  key: 'test.two-many-joins',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'status', expression: 'o.status', tableAlias: 'orders' }],
  measures: [
    // SUM on order_items — a many-join table. Unsafe ONLY because order_notes
    // (the OTHER many-join) also multiplies rows of the whole result set.
    {
      kind: 'aggregate',
      key: 'item_qty_total',
      expression: 'oi.qty',
      tableAlias: 'order_items',
      aggregateFunction: 'SUM',
    },
  ],
  joins: [
    {
      tableAlias: 'order_items',
      sql: 'LEFT JOIN order_items oi ON oi.order_id = o.id',
      type: 'left',
      cardinality: 'many',
    },
    {
      tableAlias: 'order_notes',
      sql: 'LEFT JOIN order_notes n ON n.order_id = o.id',
      type: 'left',
      cardinality: 'many',
    },
  ],
  tenantColumns: {
    orders: { column: 'tenant_id', isArray: false },
    order_items: { column: 'tenant_id', isArray: false },
    order_notes: { column: 'tenant_id', isArray: false },
  },
  systemReports: [
    { name: 'Test report', selection: { dimensions: ['status'], measures: ['item_qty_total'] } },
  ],
};

/** Cube with no joins — everything is safe. */
const cubeNoJoins: ReportCube = {
  key: 'test.no-joins',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'status', expression: 'o.status', tableAlias: 'orders' }],
  measures: [
    {
      kind: 'aggregate',
      key: 'total_amount',
      expression: 'o.amount',
      tableAlias: 'orders',
      aggregateFunction: 'SUM',
    },
  ],
  tenantColumns: {
    orders: { column: 'tenant_id', isArray: false },
  },
  systemReports: [
    { name: 'Test report', selection: { dimensions: ['status'], measures: ['total_amount'] } },
  ],
};

/**
 * Ratio measure `avg_value` over `total_amount` (unsafe, many-join) and `item_count`
 * (safe). The guard must resolve the ratio through its base measures (D7).
 */
const cubeWithRatioOverUnsafeBase: ReportCube = {
  ...cubeWithManyJoin,
  key: 'test.ratio-unsafe-base',
  measures: [
    ...cubeWithManyJoin.measures,
    { kind: 'ratio', key: 'avg_value', numerator: 'total_amount', denominator: 'item_count' },
  ],
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('checkCardinality', () => {
  describe('Scenario: Engine rejects a measure that aggregates a "one" table through a "many" join', () => {
    it('throws when selecting a SUM/AVG measure whose tableAlias is the primary table and there is a many join', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['total_amount'], // SUM on orders.amount — unsafe through many join
      };

      expect(() => checkCardinality(cubeWithManyJoin, selection)).toThrow('total_amount');
    });

    it('throws naming the unsafe measure in the error message', () => {
      const selection: ReportSelection = {
        dimensions: ['item_name'],
        measures: ['total_amount'],
      };

      let errorMessage = '';
      try {
        checkCardinality(cubeWithManyJoin, selection);
      } catch (err) {
        errorMessage = (err as Error).message;
      }

      expect(errorMessage).toContain('total_amount');
    });
  });

  describe('Scenario: Engine permits a measure on the fact table regardless when there is no many join', () => {
    it('does not throw for SUM on the primary table when all joins are one-cardinality', () => {
      const selection: ReportSelection = {
        dimensions: ['account_name'],
        measures: ['total_amount'],
      };

      expect(() => checkCardinality(cubeWithOneJoin, selection)).not.toThrow();
    });

    it('does not throw for SUM on the primary table when there are no joins', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['total_amount'],
      };

      expect(() => checkCardinality(cubeNoJoins, selection)).not.toThrow();
    });
  });

  describe('COUNT(*) is safe even with a many join', () => {
    it('does not throw for COUNT on the joined many-table (counting rows is always safe)', () => {
      const selection: ReportSelection = {
        dimensions: ['item_name'],
        measures: ['item_count'], // COUNT on order_items — safe (just counts rows)
      };

      expect(() => checkCardinality(cubeWithManyJoin, selection)).not.toThrow();
    });
  });

  describe('Scenario: SUM on a one-join table is unsafe when any many-join is also present (D2)', () => {
    it('rejects SUM on a one-cardinality join table when a many-cardinality join multiplies rows', () => {
      // Bug: the old guard only checks measure.tableAlias === primaryTableAlias.
      // accounts is a one-join (not the primary), but order_items is a many-join —
      // the many-join multiplies rows of the whole query, so SUM(accounts.revenue)
      // is also inflated. The guard must reject ANY one-side table alias, not just primary.
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['account_revenue'], // SUM on accounts (one-join), unsafe via order_items (many-join)
      };

      expect(() => checkCardinality(cubeWithOneAndManyJoin, selection)).toThrow('account_revenue');
    });
  });

  describe('Scenario: cross fan-out — SUM on a many-join table is unsafe when ANOTHER many-join also exists', () => {
    it('rejects SUM on a many-join table when a second many-cardinality join is also present', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['item_qty_total'], // SUM on order_items — unsafe via order_notes (2nd many-join)
      };

      expect(() => checkCardinality(cubeWithTwoManyJoins, selection)).toThrow('item_qty_total');
    });

    it('does NOT reject SUM on a many-join table when it is the ONLY many-join (pilot shape unchanged)', () => {
      // cubeWithManyJoin has exactly one many-join (order_items). Aggregating that
      // table's OWN column with only one many-join present is genuinely safe —
      // each order_items row appears exactly once, no cross-join multiplication.
      const selection: ReportSelection = {
        dimensions: ['item_name'],
        measures: ['item_price_sum'], // SUM on order_items — safe: single many-join only
      };

      expect(() => checkCardinality(cubeWithManyJoin, selection)).not.toThrow();
    });
  });

  describe('Scenario: Unsafe base measure makes the ratio unsafe (D7)', () => {
    it('rejects a ratio whose numerator is an unsafe SUM through a many join, naming the ratio', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: ['avg_value'],
      };

      expect(() => checkCardinality(cubeWithRatioOverUnsafeBase, selection)).toThrow(/avg_value/);
    });

    it('does not reject a ratio whose bases are both safe', () => {
      const cube: ReportCube = {
        ...cubeWithOneJoin,
        measures: [
          ...cubeWithOneJoin.measures,
          {
            kind: 'ratio',
            key: 'safe_ratio',
            numerator: 'total_amount',
            denominator: 'total_amount',
          },
        ],
      };
      const selection: ReportSelection = { dimensions: ['account_name'], measures: ['safe_ratio'] };

      expect(() => checkCardinality(cube, selection)).not.toThrow();
    });
  });

  describe('Scenario: Measure used only by a filter or by the sort is cardinality-checked (D7)', () => {
    it('rejects a gte filter on an unsafe measure not present in selection.measures', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: [],
        filters: [{ id: 'total_amount', operator: 'gte', value: { number: 100 } }],
      };

      expect(() => checkCardinality(cubeWithManyJoin, selection)).toThrow(/total_amount/);
    });

    it('rejects a sort on an unsafe measure not present in selection.measures', () => {
      const selection: ReportSelection = {
        dimensions: ['status'],
        measures: [],
        sort: [{ id: 'total_amount', desc: true }],
      };

      expect(() => checkCardinality(cubeWithManyJoin, selection)).toThrow(/total_amount/);
    });

    it('does not throw when a filter/sort references only safe measures', () => {
      const selection: ReportSelection = {
        dimensions: ['item_name'],
        measures: [],
        filters: [{ id: 'item_count', operator: 'gte', value: { number: 1 } }],
        sort: [{ id: 'item_price_sum', desc: false }],
      };

      expect(() => checkCardinality(cubeWithManyJoin, selection)).not.toThrow();
    });
  });
});
