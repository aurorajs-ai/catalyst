import type { Mock } from 'vitest';
import type { ReportCube, ReportPagination, ReportSelection } from '../report-cube.types.js';
import type { BuilderResult } from '../report-query.builder.js';
import { ClientMode } from './client-mode.js';

// ---------------------------------------------------------------------------
// Fixture
// ---------------------------------------------------------------------------

const cube: ReportCube = {
  key: 'test.client-mode',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'status', expression: 'o.status', tableAlias: 'orders' }],
  measures: [
    {
      kind: 'aggregate',
      key: 'count',
      expression: '*',
      tableAlias: 'orders',
      aggregateFunction: 'COUNT',
    },
  ],
  tenantColumns: {
    orders: { column: 'o.tenant_id', isArray: false },
  },
  systemReports: [
    { name: 'Test report', selection: { dimensions: ['status'], measures: ['count'] } },
  ],
};

const selection: ReportSelection = {
  dimensions: ['status'],
  measures: ['count'],
};

const columns = [
  { key: 'status', type: 'dimension' as const },
  { key: 'count', type: 'measure' as const },
];

function makeRows(n: number): unknown[][] {
  return Array.from({ length: n }, (_, i) => [`status-${i}`, String(i)]);
}

/** Simulates a builder that returns `rowCount` rows (capped by the limit option). */
function makeBuilder(rowCount: number): { buildAndExecute: Mock } {
  return {
    buildAndExecute: vi.fn().mockImplementation((_cube, _sel, _predicates, options) => {
      const limit = options?.limit ?? rowCount;
      const rows = makeRows(Math.min(rowCount, limit));
      const result: BuilderResult = {
        columns,
        rows,
        meta: { mode: 'client', total: null },
      };
      return Promise.resolve(result);
    }),
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ClientMode', () => {
  describe('Scenario: Result under cap returns rows normally', () => {
    it('returns full row set and no tooLarge flag when row count is below the cap', async () => {
      const cap = 100;
      const builder = makeBuilder(50); // 50 rows < cap
      const mode = new ClientMode({ cap });

      const result = await mode.execute(cube, selection, [], builder as any);

      expect((result as any).tooLarge).toBeFalsy();
      expect(result.rows).toHaveLength(50);
      expect(result.columns).toHaveLength(2);
    });

    it('returns full row set when row count equals cap exactly (boundary: not over)', async () => {
      const cap = 50;
      const builder = makeBuilder(50); // exactly at cap — NOT over
      const mode = new ClientMode({ cap });

      const result = await mode.execute(cube, selection, [], builder as any);

      expect((result as any).tooLarge).toBeFalsy();
      expect(result.rows).toHaveLength(50);
    });
  });

  describe('Scenario: Result over cap returns tooLarge sentinel', () => {
    it('returns tooLarge sentinel when row count exceeds the cap', async () => {
      const cap = 10;
      const builder = makeBuilder(cap + 1); // one over cap
      const mode = new ClientMode({ cap });

      const result = await mode.execute(cube, selection, [], builder as any);

      expect(result).toEqual({
        tooLarge: true,
        columns: [],
        rows: [],
        meta: { total: null },
      });
    });

    it('does not include any partial row data in the tooLarge result', async () => {
      const cap = 5;
      const builder = makeBuilder(1000); // way over cap
      const mode = new ClientMode({ cap });

      const result = await mode.execute(cube, selection, [], builder as any);

      expect((result as any).rows).toHaveLength(0);
      expect((result as any).columns).toHaveLength(0);
    });
  });

  describe('Scenario: Pagination params are ignored in client mode', () => {
    it('executes a single full query regardless of pagination input', async () => {
      const cap = 100;
      const builder = makeBuilder(20);
      const mode = new ClientMode({ cap });
      const pagination: ReportPagination = { page: 2, pageSize: 5 };

      const result = await mode.execute(cube, selection, [], builder as any, { pagination });

      // Single call to builder
      expect(builder.buildAndExecute).toHaveBeenCalledTimes(1);
      // Result is the full 20 rows, not paginated
      expect(result.rows).toHaveLength(20);
    });

    it('passes limit = cap+1 to the builder (overflow detection), not pageSize', async () => {
      const cap = 100;
      const builder = makeBuilder(20);
      const mode = new ClientMode({ cap });
      const pagination: ReportPagination = { page: 1, pageSize: 10 };

      await mode.execute(cube, selection, [], builder as any, { pagination });

      const calledOptions = builder.buildAndExecute.mock.calls[0][3];
      expect(calledOptions.limit).toBe(cap + 1);
    });
  });

  describe('Cap configuration', () => {
    it('uses a custom cap value when provided', async () => {
      const customCap = 3;
      const builder = makeBuilder(4); // 4 > 3 → tooLarge
      const mode = new ClientMode({ cap: customCap });

      const result = await mode.execute(cube, selection, [], builder as any);

      expect((result as any).tooLarge).toBe(true);
    });

    it('uses the default cap of 50000 when no cap is specified', () => {
      const mode = new ClientMode();
      expect((mode as any).cap).toBe(50_000);
    });
  });

  describe('Scenario: Client mode applies filters in SQL (one compilation path, D6)', () => {
    it('forwards the compiled where/having/orderBy to the builder', async () => {
      const cap = 100;
      const builder = makeBuilder(10);
      const mode = new ClientMode({ cap });

      await mode.execute(cube, selection, [], builder as any, {
        extraWhere: ['(evt.start_at) >= $filter_0_from AND (evt.end_at) < $filter_0_to'],
        extraHaving: ['SUM(o.amount) >= $filter_1'],
        orderBy: 'o.status ASC',
        binds: { filter_0_from: '2026-09-01T00:00:00.000Z' },
      });

      const calledOptions = builder.buildAndExecute.mock.calls[0][3];
      expect(calledOptions.extraWhere).toEqual([
        '(evt.start_at) >= $filter_0_from AND (evt.end_at) < $filter_0_to',
      ]);
      expect(calledOptions.extraHaving).toEqual(['SUM(o.amount) >= $filter_1']);
      expect(calledOptions.orderBy).toBe('o.status ASC');
      expect(calledOptions.binds).toEqual({ filter_0_from: '2026-09-01T00:00:00.000Z' });
    });

    it('evaluates the row cap on the filtered result (limit still cap+1)', async () => {
      const cap = 100;
      const builder = makeBuilder(20);
      const mode = new ClientMode({ cap });

      await mode.execute(cube, selection, [], builder as any, {
        extraWhere: ['(o.status) = $filter_0'],
        binds: { filter_0: 'active' },
      });

      const calledOptions = builder.buildAndExecute.mock.calls[0][3];
      expect(calledOptions.limit).toBe(cap + 1);
    });
  });
});
