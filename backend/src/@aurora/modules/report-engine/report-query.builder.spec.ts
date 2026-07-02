import type { ColumnMeta, ReportCube, ReportSelection } from './report-cube.types';
import { ReportQueryBuilder } from './report-query.builder';

// ---------------------------------------------------------------------------
// Fixture cube
// ---------------------------------------------------------------------------

const salesCube: ReportCube = {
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

const salesSelection: ReportSelection = {
  dimensions: ['status', 'region'],
  measures: ['total_amount', 'order_count'],
};

// ---------------------------------------------------------------------------
// Mock Sequelize instance
// ---------------------------------------------------------------------------

/**
 * Sequelize with QueryTypes.SELECT returns T[] directly (not [T[], Metadata]).
 * The objects are keyed by the column alias used in the SELECT clause.
 */
function makeMockSequelize(rows: Record<string, unknown>[] = []): { query: jest.Mock } {
  return {
    query: jest.fn().mockResolvedValue(rows),
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ReportQueryBuilder', () => {
  describe('Scenario: Result shape always contains columns, rows, and meta', () => {
    it('returns an object with columns, rows, and meta when query succeeds', async () => {
      const mockObjects = [
        { status: 'active', region: 'north', total_amount: '1000', order_count: '5' },
      ];
      const sequelize = makeMockSequelize(mockObjects);
      const builder = new ReportQueryBuilder(sequelize as any);

      const result = await builder.buildAndExecute(salesCube, salesSelection, []);

      expect(result).toHaveProperty('columns');
      expect(result).toHaveProperty('rows');
      expect(result).toHaveProperty('meta');
      expect(Array.isArray(result.columns)).toBe(true);
      expect(Array.isArray(result.rows)).toBe(true);
    });

    it('rows contains data from sequelize.query converted to column-ordered arrays', async () => {
      const mockObjects = [
        { status: 'active', region: 'north', total_amount: '1000', order_count: '5' },
        { status: 'closed', region: 'south', total_amount: '500', order_count: '3' },
      ];
      const sequelize = makeMockSequelize(mockObjects);
      const builder = new ReportQueryBuilder(sequelize as any);

      const result = await builder.buildAndExecute(salesCube, salesSelection, []);

      // Rows are ordered arrays following columns: [status, region, total_amount, order_count]
      expect(result.rows).toEqual([
        ['active', 'north', '1000', '5'],
        ['closed', 'south', '500', '3'],
      ]);
    });
  });

  describe('Scenario: Columns list dimensions first, then measures', () => {
    it('returns dimension columns before measure columns', async () => {
      const sequelize = makeMockSequelize([]);
      const builder = new ReportQueryBuilder(sequelize as any);

      const result = await builder.buildAndExecute(salesCube, salesSelection, []);

      const dimColumns = result.columns.filter((c: ColumnMeta) => c.type === 'dimension');
      const measureColumns = result.columns.filter((c: ColumnMeta) => c.type === 'measure');

      expect(dimColumns.length).toBe(2);
      expect(measureColumns.length).toBe(2);

      // All dimensions must appear before any measure in the array
      const lastDimIndex = result.columns.findLastIndex((c: ColumnMeta) => c.type === 'dimension');
      const firstMeasureIndex = result.columns.findIndex((c: ColumnMeta) => c.type === 'measure');

      expect(lastDimIndex).toBeLessThan(firstMeasureIndex);
    });

    it('column keys match the selection dimensions followed by selection measures', async () => {
      const sequelize = makeMockSequelize([]);
      const builder = new ReportQueryBuilder(sequelize as any);

      const result = await builder.buildAndExecute(salesCube, salesSelection, []);

      const keys = result.columns.map((c: ColumnMeta) => c.key);
      expect(keys).toEqual(['status', 'region', 'total_amount', 'order_count']);
    });
  });

  describe('Scenario: Column labels resolved from display.label (Change 2 correction)', () => {
    it('resolves ColumnMeta.label from display.label, falling back to key when absent', async () => {
      const cubeWithDisplayLabels: ReportCube = {
        ...salesCube,
        dimensions: [
          {
            key: 'status',
            expression: 'o.status',
            tableAlias: 'orders',
            display: { label: 'Estado' },
          },
          {
            key: 'region',
            expression: 'o.region',
            tableAlias: 'orders',
            // no display.label — should fall back to key
          },
        ],
        measures: [
          {
            key: 'total_amount',
            expression: 'o.amount',
            tableAlias: 'orders',
            aggregateFunction: 'SUM',
            display: { label: 'Total (€)' },
          },
          {
            key: 'order_count',
            expression: '*',
            tableAlias: 'orders',
            aggregateFunction: 'COUNT',
            // no display.label — should fall back to key
          },
        ],
      };

      const sequelize = makeMockSequelize([]);
      const builder = new ReportQueryBuilder(sequelize as any);

      const result = await builder.buildAndExecute(cubeWithDisplayLabels, salesSelection, []);

      const byKey = Object.fromEntries(result.columns.map((c: ColumnMeta) => [c.key, c.label]));

      // dim with display.label: uses the label from display
      expect(byKey['status']).toBe('Estado');
      // dim without display.label: falls back to key
      expect(byKey['region']).toBe('region');
      // measure with display.label: uses the label from display
      expect(byKey['total_amount']).toBe('Total (€)');
      // measure without display.label: falls back to key
      expect(byKey['order_count']).toBe('order_count');
    });
  });

  describe('Scenario: buildColumnMeta propagates display config (D1)', () => {
    it('copies each column display into the emitted ColumnMeta when declared', async () => {
      const cubeWithDisplay: ReportCube = {
        ...salesCube,
        dimensions: [
          {
            key: 'status',
            expression: 'o.status',
            tableAlias: 'orders',
            display: {
              label: 'Estado',
              columnType: 'STRING',
              size: 200,
              sortable: false,
              searchable: true,
            },
          },
          {
            key: 'region',
            expression: 'o.region',
            tableAlias: 'orders',
            // No display — must emit undefined for this column
          },
        ],
        measures: [
          {
            key: 'total_amount',
            expression: 'o.amount',
            tableAlias: 'orders',
            aggregateFunction: 'SUM',
            display: { label: 'Total (€)', columnType: 'NUMBER', align: 'right', minSize: 120 },
          },
          {
            key: 'order_count',
            expression: '*',
            tableAlias: 'orders',
            aggregateFunction: 'COUNT',
            // No display — must emit undefined
          },
        ],
      };

      const sequelize = makeMockSequelize([]);
      const builder = new ReportQueryBuilder(sequelize as any);
      const columns = builder.buildColumnMeta(cubeWithDisplay, salesSelection);
      const byKey = Object.fromEntries(columns.map((c) => [c.key, c.display]));

      // Dimension with display: config propagated including label and searchable
      expect(byKey['status']).toEqual({
        label: 'Estado',
        columnType: 'STRING',
        size: 200,
        sortable: false,
        searchable: true,
      });
      // Dimension without display: no display in output
      expect(byKey['region']).toBeUndefined();
      // Measure with display: config propagated including label
      expect(byKey['total_amount']).toEqual({
        label: 'Total (€)',
        columnType: 'NUMBER',
        align: 'right',
        minSize: 120,
      });
      // Measure without display: no display in output
      expect(byKey['order_count']).toBeUndefined();
    });

    it('emits undefined display when no column in the cube has a display', async () => {
      const sequelize = makeMockSequelize([]);
      const builder = new ReportQueryBuilder(sequelize as any);
      const columns = builder.buildColumnMeta(salesCube, salesSelection);

      for (const col of columns) {
        expect(col.display).toBeUndefined();
      }
    });
  });

  describe('SQL construction', () => {
    it('calls sequelize.query with parametrized binds (not raw string interpolation)', async () => {
      const sequelize = makeMockSequelize([]);
      const builder = new ReportQueryBuilder(sequelize as any);

      const tenantPredicates = ['o.tenant_id IN (:dTenants_orders)'];
      await builder.buildAndExecute(salesCube, salesSelection, tenantPredicates, {
        binds: { dTenants_orders: ['tenant-1', 'tenant-2'] },
      });

      const [calledSql, calledOptions] = sequelize.query.mock.calls[0];

      // SQL must be a string
      expect(typeof calledSql).toBe('string');
      // Options must carry bind object (parametrized, not interpolated)
      expect(calledOptions).toHaveProperty('bind');
    });

    it('includes GROUP BY in the generated SQL', async () => {
      const sequelize = makeMockSequelize([]);
      const builder = new ReportQueryBuilder(sequelize as any);

      await builder.buildAndExecute(salesCube, salesSelection, []);

      const [calledSql] = sequelize.query.mock.calls[0];
      expect(calledSql.toUpperCase()).toContain('GROUP BY');
    });

    it('wraps the GROUP BY query in SELECT COUNT(*) FROM (...) when countOnly=true', async () => {
      // Bug fix: countOnly was declared in BuildExecuteOptions but never honoured in buildSql.
      // Server mode uses countOnly=true for the total-groups query — must produce a count query.
      const sequelize = makeMockSequelize([{ count: '42' }]);
      const builder = new ReportQueryBuilder(sequelize as any);

      await builder.buildAndExecute(salesCube, salesSelection, [], { countOnly: true });

      const [calledSql] = sequelize.query.mock.calls[0];
      const upper = calledSql.toUpperCase();
      // Must be a COUNT wrapper, not a plain GROUP BY select
      expect(upper).toContain('SELECT COUNT(*)');
      expect(upper).toContain('FROM (');
      // The inner GROUP BY must still be present (inside the subquery)
      expect(upper).toContain('GROUP BY');
    });

    it('C1: countOnly path returns parseable numeric count in rows[0][0], not undefined', async () => {
      // Real-seam test: mock ONLY sequelize.query, run the REAL builder.buildAndExecute.
      // Before the fix, buildAndExecute routes the { count: '42' } object through
      // objectsToArrays(rawRows, columns) where columns are [status, region, total_amount,
      // order_count] — none matches 'count' → rows: [[undefined,undefined,undefined,undefined]].
      // extractGroupCount(rows) then gets parseInt(undefined) = NaN → total:0.
      // After the fix: countOnly path bypasses objectsToArrays and returns rows:[[42]] directly.
      const sequelize = makeMockSequelize([{ count: '42' }]);
      const builder = new ReportQueryBuilder(sequelize as any);

      const result = await builder.buildAndExecute(salesCube, salesSelection, [], {
        countOnly: true,
      });

      expect(result.rows).toHaveLength(1);
      expect(result.rows[0]).toHaveLength(1);
      // Must be parseable as 42, not undefined/NaN/0
      expect(parseInt(String(result.rows[0][0]), 10)).toBe(42);
    });

    it('baseFilter predicates appear in the generated WHERE clause', async () => {
      // RED: this test must FAIL before cube.baseFilter is spliced into wherePredicates
      // in buildSql. The builder currently only merges tenantPredicates and extraWhere;
      // baseFilter is not yet read from the cube.
      //
      // GREEN: once buildSql reads cube.baseFilter and inserts it between tenantPredicates
      // and extraWhere, the generated SQL will include the predicate and this test passes.
      //
      // REFACTOR note: the predicate is a developer-written fixed SQL fragment (not user input),
      // so it is safe to embed verbatim — same trust model as the JOIN clauses in cube.joins.
      const cubeWithBaseFilter: ReportCube = {
        ...salesCube,
        baseFilter: ['x.deleted_at IS NULL'],
      };

      const sequelize = makeMockSequelize([]);
      const builder = new ReportQueryBuilder(sequelize as any);

      // Pass a tenant predicate too — baseFilter must appear alongside tenant predicates
      const tenantPredicates = ['o.tenant_id IN (:dTenants_orders)'];
      await builder.buildAndExecute(cubeWithBaseFilter, salesSelection, tenantPredicates, {
        binds: { dTenants_orders: ['tenant-1'] },
      });

      const [calledSql] = sequelize.query.mock.calls[0];

      // The WHERE clause must contain the baseFilter predicate verbatim.
      expect(calledSql).toContain('x.deleted_at IS NULL');
      // It must also still contain the tenant predicate — baseFilter doesn't replace it.
      expect(calledSql).toContain('o.tenant_id IN (:dTenants_orders)');
      // Removing baseFilter from the cube definition would break this assertion,
      // proving the test is not tautological.
    });
  });
});
