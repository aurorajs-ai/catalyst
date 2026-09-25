import type { Mock } from 'vitest';
import type { ColumnMeta, ReportCube, ReportSelection } from './report-cube.types.js';
import { compileMeasureExpression, ReportQueryBuilder } from './report-query.builder.js';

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
// Mock pg.Pool
// ---------------------------------------------------------------------------

/**
 * F3 cutover: the builder now talks to a raw `pg.Pool` (design decision —
 * report-engine does not go through the Drizzle aggregation port). `pool.query`
 * resolves a `QueryResult`-shaped object (`{ rows, rowCount, ... }`), NOT the
 * bare array Sequelize's `QueryTypes.SELECT` returned. Objects are keyed by
 * the column alias used in the SELECT clause, same as before.
 */
function makeMockPgPool(rows: Record<string, unknown>[] = []): { query: Mock } {
  return {
    query: vi.fn().mockResolvedValue({ rows }),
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
      const pool = makeMockPgPool(mockObjects);
      const builder = new ReportQueryBuilder(pool as any);

      const result = await builder.buildAndExecute(salesCube, salesSelection, []);

      expect(result).toHaveProperty('columns');
      expect(result).toHaveProperty('rows');
      expect(result).toHaveProperty('meta');
      expect(Array.isArray(result.columns)).toBe(true);
      expect(Array.isArray(result.rows)).toBe(true);
    });

    it('rows contains data from pool.query converted to column-ordered arrays', async () => {
      const mockObjects = [
        { status: 'active', region: 'north', total_amount: '1000', order_count: '5' },
        { status: 'closed', region: 'south', total_amount: '500', order_count: '3' },
      ];
      const pool = makeMockPgPool(mockObjects);
      const builder = new ReportQueryBuilder(pool as any);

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
      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);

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
      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);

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
            kind: 'aggregate',
            key: 'total_amount',
            expression: 'o.amount',
            tableAlias: 'orders',
            aggregateFunction: 'SUM',
            display: { label: 'Total (€)' },
          },
          {
            kind: 'aggregate',
            key: 'order_count',
            expression: '*',
            tableAlias: 'orders',
            aggregateFunction: 'COUNT',
            // no display.label — should fall back to key
          },
        ],
      };

      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);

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
            kind: 'aggregate',
            key: 'total_amount',
            expression: 'o.amount',
            tableAlias: 'orders',
            aggregateFunction: 'SUM',
            display: { label: 'Total (€)', columnType: 'NUMBER', align: 'right', minSize: 120 },
          },
          {
            kind: 'aggregate',
            key: 'order_count',
            expression: '*',
            tableAlias: 'orders',
            aggregateFunction: 'COUNT',
            // No display — must emit undefined
          },
        ],
      };

      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);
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
      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);
      const columns = builder.buildColumnMeta(salesCube, salesSelection);

      for (const col of columns) {
        expect(col.display).toBeUndefined();
      }
    });
  });

  describe('SQL construction', () => {
    it('calls pool.query with (text, values) — positional binds, not raw string interpolation', async () => {
      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);

      // Realistic tenant predicate exactly as ReportTenantScoper generates it
      // (BR-REPORT-001: scalar tenant column, `= ANY($bindKey)` named-bind syntax).
      const tenantPredicates = ['o.tenant_id = ANY($dTenants_orders)'];
      await builder.buildAndExecute(salesCube, salesSelection, tenantPredicates, {
        binds: { dTenants_orders: ['tenant-1', 'tenant-2'] },
      });

      const [calledText, calledValues] = pool.query.mock.calls[0];

      // SQL text must be a string, values a positional array (pg native form).
      expect(typeof calledText).toBe('string');
      expect(Array.isArray(calledValues)).toBe(true);
    });

    it('includes GROUP BY in the generated SQL', async () => {
      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);

      await builder.buildAndExecute(salesCube, salesSelection, []);

      const [calledText] = pool.query.mock.calls[0];
      expect(calledText.toUpperCase()).toContain('GROUP BY');
    });

    it('wraps the GROUP BY query in SELECT COUNT(*) FROM (...) when countOnly=true', async () => {
      // Bug fix: countOnly was declared in BuildExecuteOptions but never honoured in buildSql.
      // Server mode uses countOnly=true for the total-groups query — must produce a count query.
      const pool = makeMockPgPool([{ count: '42' }]);
      const builder = new ReportQueryBuilder(pool as any);

      await builder.buildAndExecute(salesCube, salesSelection, [], { countOnly: true });

      const [calledText] = pool.query.mock.calls[0];
      const upper = calledText.toUpperCase();
      // Must be a COUNT wrapper, not a plain GROUP BY select
      expect(upper).toContain('SELECT COUNT(*)');
      expect(upper).toContain('FROM (');
      // The inner GROUP BY must still be present (inside the subquery)
      expect(upper).toContain('GROUP BY');
    });

    it('C1: countOnly path returns parseable numeric count in rows[0][0], not undefined', async () => {
      // Real-seam test: mock ONLY pool.query, run the REAL builder.buildAndExecute.
      // Before the fix, buildAndExecute routes the { count: '42' } object through
      // objectsToArrays(rawRows, columns) where columns are [status, region, total_amount,
      // order_count] — none matches 'count' → rows: [[undefined,undefined,undefined,undefined]].
      // extractGroupCount(rows) then gets parseInt(undefined) = NaN → total:0.
      // After the fix: countOnly path bypasses objectsToArrays and returns rows:[[42]] directly.
      const pool = makeMockPgPool([{ count: '42' }]);
      const builder = new ReportQueryBuilder(pool as any);

      const result = await builder.buildAndExecute(salesCube, salesSelection, [], {
        countOnly: true,
      });

      expect(result.rows).toHaveLength(1);
      expect(result.rows[0]).toHaveLength(1);
      // Must be parseable as 42, not undefined/NaN/0
      const cell = result.rows[0][0];
      expect(typeof cell === 'string' || typeof cell === 'number').toBe(true);
      expect(parseInt(String(cell as string | number), 10)).toBe(42);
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

      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);

      // Pass a tenant predicate too — baseFilter must appear alongside tenant predicates
      const tenantPredicates = ['o.tenant_id = ANY($dTenants_orders)'];
      await builder.buildAndExecute(cubeWithBaseFilter, salesSelection, tenantPredicates, {
        binds: { dTenants_orders: ['tenant-1'] },
      });

      const [calledText] = pool.query.mock.calls[0];

      // The WHERE clause must contain the baseFilter predicate verbatim.
      expect(calledText).toContain('x.deleted_at IS NULL');
      // It must also still contain the (translated) tenant predicate — baseFilter doesn't replace it.
      expect(calledText).toContain('o.tenant_id = ANY($1)');
      // Removing baseFilter from the cube definition would break this assertion,
      // proving the test is not tautological.
    });
  });

  // ---------------------------------------------------------------------------
  // Named-bind → positional translation (BR-REPORT-001/BR-REPORT-002 byte-equivalence)
  //
  // ReportTenantScoper builds tenant predicates with NAMED placeholders
  // ($bindKey, the incumbent's Sequelize BIND syntax). The builder MUST
  // translate them to pg's native positional form ($1, $2, …) + an ordered
  // values array WITHOUT altering predicate structure — a byte-for-byte
  // change to the predicate shape (= ANY / && / IS NULL OR) would silently
  // break tenant scoping. These tests pin the exact predicate shapes
  // ReportTenantScoper.buildPredicate emits.
  // ---------------------------------------------------------------------------
  describe('Named-bind to positional translation (tenant-scoping byte-equivalence)', () => {
    it('scalar tenant column "col = ANY($bind)" translates to "col = ANY($1)" with the tenant array at values[0]', async () => {
      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);

      const tenantPredicates = ['o.tenant_id = ANY($dTenants_orders)'];
      await builder.buildAndExecute(salesCube, salesSelection, tenantPredicates, {
        binds: { dTenants_orders: ['tenant-1', 'tenant-2'] },
      });

      const [calledText, calledValues] = pool.query.mock.calls[0];
      expect(calledText).toContain('o.tenant_id = ANY($1)');
      expect(calledText).not.toContain('$dTenants_orders');
      expect(calledValues).toEqual([['tenant-1', 'tenant-2']]);
    });

    it('array-overlap tenant column "col && $bind" translates to "col && $1" preserving the operator', async () => {
      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);

      const tenantPredicates = ['o.tenant_ids && $dTenants_orders'];
      await builder.buildAndExecute(salesCube, salesSelection, tenantPredicates, {
        binds: { dTenants_orders: ['tenant-1'] },
      });

      const [calledText, calledValues] = pool.query.mock.calls[0];
      expect(calledText).toContain('o.tenant_ids && $1');
      expect(calledValues).toEqual([['tenant-1']]);
    });

    it('nullable-wrapped predicate "(col IS NULL OR col = ANY($bind))" preserves the OR structure', async () => {
      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);

      const tenantPredicates = ['(o.tenant_id IS NULL OR o.tenant_id = ANY($dTenants_orders))'];
      await builder.buildAndExecute(salesCube, salesSelection, tenantPredicates, {
        binds: { dTenants_orders: ['tenant-1'] },
      });

      const [calledText] = pool.query.mock.calls[0];
      expect(calledText).toContain('(o.tenant_id IS NULL OR o.tenant_id = ANY($1))');
    });

    it('multiple distinct named binds (tenant scope + pagination) get distinct sequential positions', async () => {
      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);

      const tenantPredicates = ['o.tenant_id = ANY($dTenants_orders)'];
      await builder.buildAndExecute(salesCube, salesSelection, tenantPredicates, {
        binds: { dTenants_orders: ['tenant-1'] },
        limit: 50,
        offset: 100,
      });

      const [calledText, calledValues] = pool.query.mock.calls[0];
      expect(calledText).toContain('o.tenant_id = ANY($1)');
      expect(calledText).toContain('LIMIT $2');
      expect(calledText).toContain('OFFSET $3');
      expect(calledValues).toEqual([['tenant-1'], 50, 100]);
    });

    it('the SAME bind name referenced twice resolves to the SAME positional index (dedup)', async () => {
      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);

      // Contrived but valid: two tables scoped by the same tenant bind key.
      const tenantPredicates = [
        'o.tenant_id = ANY($dTenants_orders)',
        'o.secondary_tenant_id = ANY($dTenants_orders)',
      ];
      await builder.buildAndExecute(salesCube, salesSelection, tenantPredicates, {
        binds: { dTenants_orders: ['tenant-1'] },
      });

      const [calledText, calledValues] = pool.query.mock.calls[0];
      expect(calledText).toContain('o.tenant_id = ANY($1)');
      expect(calledText).toContain('o.secondary_tenant_id = ANY($1)');
      // Only ONE value pushed even though the name appears twice.
      expect(calledValues).toEqual([['tenant-1']]);
    });
  });

  // ---------------------------------------------------------------------------
  // Measure kinds (D7) — compileMeasureExpression, ratio rendering, ORDER BY
  // ---------------------------------------------------------------------------
  describe('Measure kinds — ratio and aggregate (D7)', () => {
    const ratioCube: ReportCube = {
      key: 'test.ratio',
      resultMode: 'client',
      primaryTableAlias: 'evt',
      primaryTableSql: 'production_event evt',
      dimensions: [{ key: 'status', expression: 'evt.status', tableAlias: 'evt' }],
      measures: [
        {
          kind: 'aggregate',
          key: 'kilos',
          expression: 'evt.total_weight / 1000.0',
          tableAlias: 'evt',
          aggregateFunction: 'SUM',
        },
        {
          kind: 'aggregate',
          key: 'hours',
          expression: 'evt.total_duration / 3600.0',
          tableAlias: 'evt',
          aggregateFunction: 'SUM',
        },
        { kind: 'ratio', key: 'kg_per_hour', numerator: 'kilos', denominator: 'hours' },
      ],
      tenantColumns: {},
      systemReports: [{ name: 'Test', selection: { dimensions: ['status'], measures: ['kilos'] } }],
    };

    it('compileMeasureExpression renders FN(expression) for an aggregate measure', () => {
      expect(compileMeasureExpression(ratioCube, 'kilos')).toBe('SUM(evt.total_weight / 1000.0)');
    });

    it('compileMeasureExpression renders a zero-safe ratio over its two base measures', () => {
      expect(compileMeasureExpression(ratioCube, 'kg_per_hour')).toBe(
        '(SUM(evt.total_weight / 1000.0))::numeric / NULLIF((SUM(evt.total_duration / 3600.0))::numeric, 0)',
      );
    });

    it('SELECT renders the ratio expression aliased by its key, without selecting its base measures', async () => {
      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);
      const selection: ReportSelection = { dimensions: ['status'], measures: ['kg_per_hour'] };

      await builder.buildAndExecute(ratioCube, selection, []);

      const [calledText] = pool.query.mock.calls[0];
      expect(calledText).toContain(
        '(SUM(evt.total_weight / 1000.0))::numeric / NULLIF((SUM(evt.total_duration / 3600.0))::numeric, 0) AS "kg_per_hour"',
      );
      // The base measures are NOT independently selected.
      expect(calledText).not.toContain('AS "kilos"');
      expect(calledText).not.toContain('AS "hours"');
    });

    it('SELECT still renders FN(expression) for a plain aggregate measure', async () => {
      const pool = makeMockPgPool([]);
      const builder = new ReportQueryBuilder(pool as any);
      const selection: ReportSelection = { dimensions: ['status'], measures: ['kilos'] };

      await builder.buildAndExecute(ratioCube, selection, []);

      const [calledText] = pool.query.mock.calls[0];
      expect(calledText).toContain('SUM(evt.total_weight / 1000.0) AS "kilos"');
    });

    describe('buildOrderBy (moved from ServerMode into the builder)', () => {
      it('ORDER BY on a ratio measure uses the ratio expression', () => {
        const pool = makeMockPgPool([]);
        const builder = new ReportQueryBuilder(pool as any);
        const selection: ReportSelection = { dimensions: ['status'], measures: ['kg_per_hour'] };

        const orderBy = builder.buildOrderBy(ratioCube, selection, [
          { id: 'kg_per_hour', desc: true },
        ]);

        expect(orderBy).toContain(
          '(SUM(evt.total_weight / 1000.0))::numeric / NULLIF((SUM(evt.total_duration / 3600.0))::numeric, 0) DESC',
        );
      });

      it('tie-breaker is the first selected dimension when no sort is requested', () => {
        const pool = makeMockPgPool([]);
        const builder = new ReportQueryBuilder(pool as any);
        const selection: ReportSelection = { dimensions: ['status'], measures: ['kilos'] };

        const orderBy = builder.buildOrderBy(ratioCube, selection, []);

        expect(orderBy).toBe('evt.status ASC');
      });

      it('appends the first selected dimension as a tie-breaker after an explicit sort', () => {
        const pool = makeMockPgPool([]);
        const builder = new ReportQueryBuilder(pool as any);
        const selection: ReportSelection = { dimensions: ['status'], measures: ['kilos'] };

        const orderBy = builder.buildOrderBy(ratioCube, selection, [{ id: 'kilos', desc: true }]);

        expect(orderBy).toBe('SUM(evt.total_weight / 1000.0) DESC, evt.status ASC');
      });

      it('F4 (gate finding): NO tie-breaker when the selection has zero dimensions, even though the cube declares one', () => {
        // ratioCube.dimensions has "status" — the OLD `cube.dimensions[0]?.key` fallback
        // would order by evt.status even though it is NOT in this query's GROUP BY (only
        // selection.dimensions is grouped), producing invalid SQL. This fails today.
        const pool = makeMockPgPool([]);
        const builder = new ReportQueryBuilder(pool as any);
        const selection: ReportSelection = { dimensions: [], measures: ['kilos'] };

        const orderBy = builder.buildOrderBy(ratioCube, selection, [{ id: 'kilos', desc: true }]);

        expect(orderBy).toBe('SUM(evt.total_weight / 1000.0) DESC');
        expect(orderBy).not.toContain('evt.status');
      });

      it('F4 (gate finding): NO ORDER BY at all with zero selected dimensions and no sort', () => {
        const pool = makeMockPgPool([]);
        const builder = new ReportQueryBuilder(pool as any);
        const selection: ReportSelection = { dimensions: [], measures: ['kilos'] };

        const orderBy = builder.buildOrderBy(ratioCube, selection, []);

        expect(orderBy).toBe('');
      });
    });
  });
});
