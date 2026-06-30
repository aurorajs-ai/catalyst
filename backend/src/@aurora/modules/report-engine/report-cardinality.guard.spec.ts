import { checkCardinality } from './report-cardinality.guard';
import type { ReportCube, ReportSelection } from './report-cube.types';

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
    { key: 'total_amount', expression: 'o.amount', tableAlias: 'orders', aggregateFunction: 'SUM' },
    // COUNT(*) — safe regardless (counts rows, not sums a value that fans out)
    { key: 'item_count', expression: '*', tableAlias: 'order_items', aggregateFunction: 'COUNT' },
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
    { key: 'total_amount', expression: 'o.amount', tableAlias: 'orders', aggregateFunction: 'SUM' },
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
};

/** Cube with no joins — everything is safe. */
const cubeNoJoins: ReportCube = {
  key: 'test.no-joins',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'status', expression: 'o.status', tableAlias: 'orders' }],
  measures: [
    { key: 'total_amount', expression: 'o.amount', tableAlias: 'orders', aggregateFunction: 'SUM' },
  ],
  tenantColumns: {
    orders: { column: 'tenant_id', isArray: false },
  },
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
});
