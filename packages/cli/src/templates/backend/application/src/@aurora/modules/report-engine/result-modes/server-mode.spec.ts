import type { Mock } from 'vitest';
import type { ReportCube, ReportSelection } from '../report-cube.types.js';
import type { BuilderResult } from '../report-query.builder.js';
import { ServerMode } from './server-mode.js';

// ---------------------------------------------------------------------------
// Fixture cube
// ---------------------------------------------------------------------------

const cube: ReportCube = {
  key: 'test.server-mode',
  resultMode: 'server',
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
    orders: { column: 'o.tenant_id', isArray: false },
  },
  systemReports: [
    { name: 'Test report', selection: { dimensions: ['status'], measures: ['total_amount'] } },
  ],
};

const selection: ReportSelection = {
  dimensions: ['status', 'region'],
  measures: ['total_amount', 'order_count'],
};

const columns = [
  { key: 'status', type: 'dimension' as const },
  { key: 'region', type: 'dimension' as const },
  { key: 'total_amount', type: 'measure' as const },
  { key: 'order_count', type: 'measure' as const },
];

function makeRows(n: number): unknown[][] {
  return Array.from({ length: n }, (_, i) => [
    `status-${i}`,
    `region-${i}`,
    String(i * 100),
    String(i),
  ]);
}

/**
 * Makes a mock builder that:
 * - On countOnly calls: returns a single row with the group count.
 * - On data calls: returns the provided pageRows.
 */
function makeBuilder(
  totalGroups: number,
  pageRows: unknown[][] = [],
): { buildAndExecute: Mock; buildOrderBy: Mock } {
  return {
    buildAndExecute: vi.fn().mockImplementation((_cube, _sel, _predicates, options) => {
      if (options?.countOnly) {
        const countResult: BuilderResult = {
          columns: [{ key: 'group_count', type: 'measure' }],
          rows: [[String(totalGroups)]],
          meta: { mode: 'server', total: null },
        };
        return Promise.resolve(countResult);
      }

      const dataResult: BuilderResult = {
        columns,
        rows:
          pageRows.length > 0 ? pageRows : makeRows(Math.min(options?.limit ?? 10, totalGroups)),
        meta: { mode: 'server', total: null },
      };
      return Promise.resolve(dataResult);
    }),
    // buildOrderBy moved from ServerMode into the builder (D7/group 3) — its own
    // tie-breaking behavior is exercised in report-query.builder.spec.ts; here a
    // stub is enough since ServerMode's job is only to call it and forward the result.
    buildOrderBy: vi.fn().mockReturnValue('1 ASC'),
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ServerMode', () => {
  describe('Scenario: Server mode returns paginated rows and total count', () => {
    it('returns rows array with at most pageSize entries', async () => {
      const pageSize = 10;
      const totalGroups = 100;
      const pageRows = makeRows(pageSize);
      const builder = makeBuilder(totalGroups, pageRows);
      const mode = new ServerMode();

      const result = await mode.execute(cube, selection, [], builder as any, {
        pagination: { page: 1, pageSize },
      });

      expect(result.rows).toHaveLength(pageSize);
    });

    it('returns meta.total equal to the total group count (not source row count)', async () => {
      const totalGroups = 247;
      const builder = makeBuilder(totalGroups, makeRows(10));
      const mode = new ServerMode();

      const result = await mode.execute(cube, selection, [], builder as any, {
        pagination: { page: 1, pageSize: 10 },
      });

      expect(result.meta.total).toBe(totalGroups);
    });

    it('executes exactly two queries (COUNT + data)', async () => {
      const builder = makeBuilder(50, makeRows(10));
      const mode = new ServerMode();

      await mode.execute(cube, selection, [], builder as any, {
        pagination: { page: 1, pageSize: 10 },
      });

      expect(builder.buildAndExecute).toHaveBeenCalledTimes(2);
    });

    it('does NOT return a tooLarge sentinel in server mode regardless of row count', async () => {
      const builder = makeBuilder(1_000_000, makeRows(10));
      const mode = new ServerMode();

      const result = await mode.execute(cube, selection, [], builder as any, {
        pagination: { page: 1, pageSize: 10 },
      });

      expect((result as any).tooLarge).toBeFalsy();
    });
  });

  describe('Scenario: Dimension filter generates WHERE clause (D6 — compiled upstream)', () => {
    it('forwards a compiled dimension predicate as extraWhere to the builder', async () => {
      const builder = makeBuilder(10, makeRows(10));
      const mode = new ServerMode();

      await mode.execute(cube, selection, [], builder as any, {
        pagination: { page: 1, pageSize: 10 },
        extraWhere: ['(o.status) = $filter_0'],
        binds: { filter_0: 'active' },
      });

      const dataCall = builder.buildAndExecute.mock.calls.find((call) => !call[3]?.countOnly);
      const dataOptions = dataCall?.[3];

      expect(dataOptions?.extraWhere).toEqual(['(o.status) = $filter_0']);
      expect(dataOptions?.binds).toEqual({ filter_0: 'active' });
    });
  });

  describe('Scenario: Measure filter generates HAVING clause (D6 — compiled upstream)', () => {
    it('forwards a compiled measure predicate as extraHaving to the builder', async () => {
      const builder = makeBuilder(10, makeRows(10));
      const mode = new ServerMode();

      await mode.execute(cube, selection, [], builder as any, {
        pagination: { page: 1, pageSize: 10 },
        extraHaving: ['SUM(o.amount) >= $filter_0'],
        binds: { filter_0: 100 },
      });

      const dataCall = builder.buildAndExecute.mock.calls.find((call) => !call[3]?.countOnly);
      const dataOptions = dataCall?.[3];

      expect(dataOptions?.extraHaving).toEqual(['SUM(o.amount) >= $filter_0']);
    });
  });

  describe('Scenario: COUNT and data queries share the same filters (D6)', () => {
    it('passes identical extraWhere, extraHaving, and binds to both the COUNT and the data query', async () => {
      const builder = makeBuilder(10, makeRows(10));
      const mode = new ServerMode();

      await mode.execute(cube, selection, [], builder as any, {
        pagination: { page: 1, pageSize: 10 },
        extraWhere: ['(o.status) = $filter_0'],
        extraHaving: ['SUM(o.amount) >= $filter_1'],
        binds: { filter_0: 'active', filter_1: 100 },
      });

      const countCall = builder.buildAndExecute.mock.calls.find((call) => call[3]?.countOnly);
      const dataCall = builder.buildAndExecute.mock.calls.find((call) => !call[3]?.countOnly);

      expect(countCall?.[3]?.extraWhere).toEqual(dataCall?.[3]?.extraWhere);
      expect(countCall?.[3]?.extraHaving).toEqual(dataCall?.[3]?.extraHaving);
      expect(countCall?.[3]?.binds).toEqual(dataCall?.[3]?.binds);
    });
  });

  describe('Scenario: extractGroupCount throws on non-numeric count (regression guard)', () => {
    it('throws InternalServerErrorException when countOnly result contains a non-numeric value', async () => {
      // Arrange: builder returns a non-parseable count value on the countOnly call.
      // This test must FAIL if extractGroupCount is reverted to `return 0` on NaN.
      const badBuilder = {
        buildAndExecute: vi.fn().mockImplementation((_cube, _sel, _predicates, options) => {
          if (options?.countOnly) {
            return Promise.resolve({
              columns: [],
              rows: [['not-a-number']], // unparseable → extractGroupCount must throw, not return 0
              meta: { mode: 'server', total: null },
            });
          }
          return Promise.resolve({ columns, rows: [], meta: { mode: 'server', total: null } });
        }),
        buildOrderBy: vi.fn().mockReturnValue('1 ASC'),
      };

      const mode = new ServerMode();
      const { InternalServerErrorException } = await import('@nestjs/common');

      await expect(
        mode.execute(cube, selection, [], badBuilder as any, {
          pagination: { page: 1, pageSize: 10 },
        }),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('Scenario: ORDER BY is stable with tie-breaking', () => {
    // Tie-breaking + compiling the sort into an ORDER BY string is now the caller's
    // job (ExecuteReportService calls builder.buildOrderBy upstream — group 4, D6):
    // ServerMode just forwards the already-compiled `orderBy` string to the data query.
    it('forwards the pre-compiled orderBy string to the builder data query', async () => {
      const builder = makeBuilder(10, makeRows(10));
      const mode = new ServerMode();

      await mode.execute(cube, selection, [], builder as any, {
        pagination: { page: 1, pageSize: 10 },
        orderBy: 'o.region ASC, o.status ASC',
      });

      const dataCall = builder.buildAndExecute.mock.calls.find((call) => !call[3]?.countOnly);
      const dataOptions = dataCall?.[3];

      expect(dataOptions?.orderBy).toBe('o.region ASC, o.status ASC');
    });
  });

  describe('Scenario: Pagination input is clamped against hostile/malformed client values', () => {
    it('clamps page:0 to offset 0 (not a negative OFFSET)', async () => {
      const builder = makeBuilder(10, makeRows(10));
      const mode = new ServerMode();

      await mode.execute(cube, selection, [], builder as any, {
        pagination: { page: 0, pageSize: 10 },
      });

      const dataCall = builder.buildAndExecute.mock.calls.find((call) => !call[3]?.countOnly);
      expect(dataCall?.[3]?.offset).toBe(0);
    });

    it('clamps a negative page (page:-5) to offset 0', async () => {
      const builder = makeBuilder(10, makeRows(10));
      const mode = new ServerMode();

      await mode.execute(cube, selection, [], builder as any, {
        pagination: { page: -5, pageSize: 10 },
      });

      const dataCall = builder.buildAndExecute.mock.calls.find((call) => !call[3]?.countOnly);
      expect(dataCall?.[3]?.offset).toBe(0);
    });

    it('caps an oversized pageSize at MAX_PAGE_SIZE instead of passing it through unbounded', async () => {
      const builder = makeBuilder(10, makeRows(10));
      const mode = new ServerMode();

      await mode.execute(cube, selection, [], builder as any, {
        pagination: { page: 1, pageSize: 1_000_000 },
      });

      const dataCall = builder.buildAndExecute.mock.calls.find((call) => !call[3]?.countOnly);
      // Exact cap assertion — a `toBeLessThan(1_000_000)` inequality would still
      // pass if MAX_PAGE_SIZE were silently changed to any other value below that
      // ceiling (e.g. 900_000). Asserting the exact documented cap (1000) catches
      // a MAX_PAGE_SIZE regression the inequality would miss.
      expect(dataCall?.[3]?.limit).toBe(1000);
    });

    it('clamps pageSize:0 to a minimum of 1 (not LIMIT 0)', async () => {
      const builder = makeBuilder(10, makeRows(10));
      const mode = new ServerMode();

      await mode.execute(cube, selection, [], builder as any, {
        pagination: { page: 1, pageSize: 0 },
      });

      const dataCall = builder.buildAndExecute.mock.calls.find((call) => !call[3]?.countOnly);
      expect(dataCall?.[3]?.limit).toBe(1);
    });
  });
});
