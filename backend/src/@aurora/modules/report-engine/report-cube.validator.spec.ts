import { CardinalityError } from './report-cardinality.guard';
import type { ReportCube } from './report-cube.types';
import { validateCubeRegistration } from './report-cube.validator';
import { SelectionValidationError } from './report-selection.validator';

// ---------------------------------------------------------------------------
// Fixture cubes
// ---------------------------------------------------------------------------

const validCube: ReportCube = {
  key: 'test.valid',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'status', expression: 'o.status', tableAlias: 'orders' }],
  measures: [
    { key: 'total', expression: 'o.amount', tableAlias: 'orders', aggregateFunction: 'SUM' },
  ],
  tenantColumns: {
    orders: { column: 'tenant_id', isArray: false },
  },
};

const cubeWithJoin: ReportCube = {
  key: 'test.joined',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'category', expression: 'p.category', tableAlias: 'products' }],
  measures: [{ key: 'count', expression: '*', tableAlias: 'orders', aggregateFunction: 'COUNT' }],
  joins: [
    {
      tableAlias: 'products',
      sql: 'LEFT JOIN products p ON p.id = o.product_id',
      type: 'left',
      cardinality: 'one',
    },
  ],
  tenantColumns: {
    orders: { column: 'tenant_id', isArray: false },
    products: { column: 'tenant_id', isArray: false },
  },
};

const cubeWithMissingTenantColumn: ReportCube = {
  key: 'test.missing-tenant',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'category', expression: 'p.category', tableAlias: 'products' }],
  measures: [{ key: 'count', expression: '*', tableAlias: 'orders', aggregateFunction: 'COUNT' }],
  joins: [
    {
      tableAlias: 'products',
      sql: 'LEFT JOIN products p ON p.id = o.product_id',
      type: 'left',
      cardinality: 'one',
    },
  ],
  tenantColumns: {
    orders: { column: 'tenant_id', isArray: false },
    // 'products' is intentionally missing
  },
};

const cubeMissingPrimaryTenantColumn: ReportCube = {
  key: 'test.missing-primary-tenant',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'status', expression: 'o.status', tableAlias: 'orders' }],
  measures: [
    { key: 'total', expression: 'o.amount', tableAlias: 'orders', aggregateFunction: 'SUM' },
  ],
  tenantColumns: {
    // 'orders' (the primary table alias) is intentionally missing
  },
};

const validCubeWithSystemReports: ReportCube = {
  ...validCube,
  systemReports: [
    {
      name: 'Orders by status',
      selection: { dimensions: ['status'], measures: ['total'] },
    },
  ],
};

const cubeWithSystemReportOutsideWhitelist: ReportCube = {
  ...validCube,
  systemReports: [
    {
      name: 'Bad dimension report',
      selection: { dimensions: ['not-a-real-dimension'], measures: ['total'] },
    },
  ],
};

// A cube with a many-cardinality join, so a SUM on the primary (one-side) table
// is fan-out-unsafe — reused by checkCardinality via validateCubeRegistration.
const cubeWithManyJoinAndUnsafeSystemReport: ReportCube = {
  key: 'test.cardinality',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'status', expression: 'o.status', tableAlias: 'orders' }],
  measures: [
    { key: 'total', expression: 'o.amount', tableAlias: 'orders', aggregateFunction: 'SUM' },
  ],
  joins: [
    {
      tableAlias: 'items',
      sql: 'LEFT JOIN order_items items ON items.order_id = o.id',
      type: 'left',
      cardinality: 'many',
    },
  ],
  tenantColumns: {
    orders: { column: 'tenant_id', isArray: false },
    items: { column: 'tenant_id', isArray: false },
  },
  systemReports: [
    {
      name: 'Unsafe sum report',
      selection: { dimensions: ['status'], measures: ['total'] },
    },
  ],
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('validateCubeRegistration', () => {
  describe('Scenario: Cube registration fails when tenantColumns is incomplete', () => {
    it('throws naming the missing joined table alias when it has no tenantColumns entry', () => {
      expect(() => validateCubeRegistration(cubeWithMissingTenantColumn)).toThrow('products');
    });

    it('throws naming the missing primary table alias when it has no tenantColumns entry', () => {
      expect(() => validateCubeRegistration(cubeMissingPrimaryTenantColumn)).toThrow('orders');
    });
  });

  describe('Scenario: Cube registration succeeds when all tables have tenant columns declared', () => {
    it('does not throw for a cube with only the primary table and a matching tenantColumns entry', () => {
      expect(() => validateCubeRegistration(validCube)).not.toThrow();
    });

    it('does not throw for a cube with a join when every table alias has a tenantColumns entry', () => {
      expect(() => validateCubeRegistration(cubeWithJoin)).not.toThrow();
    });

    it('does not throw for a cube with no systemReports declared (regression)', () => {
      expect(() => validateCubeRegistration(validCube)).not.toThrow();
    });
  });

  describe('Scenario: Cube registration validates declared systemReports', () => {
    it('accepts a cube whose systemReports selections are all within the whitelist and cardinality-safe', () => {
      expect(() => validateCubeRegistration(validCubeWithSystemReports)).not.toThrow();
    });

    it('throws naming the cube, the system report instance, and the offending dimension when it is outside the whitelist', () => {
      expect(() => validateCubeRegistration(cubeWithSystemReportOutsideWhitelist)).toThrow(
        /test\.valid/,
      );
      expect(() => validateCubeRegistration(cubeWithSystemReportOutsideWhitelist)).toThrow(
        /Bad dimension report/,
      );
      expect(() => validateCubeRegistration(cubeWithSystemReportOutsideWhitelist)).toThrow(
        /not-a-real-dimension/,
      );
    });

    it('throws naming the cube, the system report instance, and the offending measure when it violates cardinality', () => {
      expect(() => validateCubeRegistration(cubeWithManyJoinAndUnsafeSystemReport)).toThrow(
        /test\.cardinality/,
      );
      expect(() => validateCubeRegistration(cubeWithManyJoinAndUnsafeSystemReport)).toThrow(
        /Unsafe sum report/,
      );
      expect(() => validateCubeRegistration(cubeWithManyJoinAndUnsafeSystemReport)).toThrow(
        /total/,
      );
    });

    it('throws when two systemReports declare the same name (find-or-create key collision)', () => {
      const cubeWithDuplicateNames: ReportCube = {
        ...validCube,
        systemReports: [
          { name: 'Same name', selection: { dimensions: ['status'], measures: ['total'] } },
          { name: '  Same name  ', selection: { dimensions: ['status'], measures: ['total'] } },
        ],
      };

      expect(() => validateCubeRegistration(cubeWithDuplicateNames)).toThrow(/test\.valid/);
      expect(() => validateCubeRegistration(cubeWithDuplicateNames)).toThrow(/Same name/);
    });

    it('does not re-prefix the cube key and preserves the typed original error as cause (whitelist violation)', () => {
      const caught = captureThrownError(() =>
        validateCubeRegistration(cubeWithSystemReportOutsideWhitelist),
      );

      // Single '[ReportEngine] Cube "…"' prefix — the wrapper must not duplicate it.
      expect(caught.message.match(/\[ReportEngine\] Cube "/g)).toHaveLength(1);
      expect(caught.cause).toBeInstanceOf(SelectionValidationError);
    });

    it('preserves the typed original error as cause (cardinality violation)', () => {
      const caught = captureThrownError(() =>
        validateCubeRegistration(cubeWithManyJoinAndUnsafeSystemReport),
      );

      expect(caught.message.match(/\[ReportEngine\] Cube "/g)).toHaveLength(1);
      expect(caught.cause).toBeInstanceOf(CardinalityError);
    });
  });
});

/** Runs `fn` expecting it to throw; fails the test if it does not. */
function captureThrownError(fn: () => void): Error {
  try {
    fn();
  } catch (error) {
    return error as Error;
  }
  throw new Error('Expected the function to throw, but it did not.');
}
