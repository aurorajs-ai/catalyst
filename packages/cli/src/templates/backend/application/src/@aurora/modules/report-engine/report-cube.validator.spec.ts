import { CardinalityError } from './report-cardinality.guard.js';
import type { ReportCube } from './report-cube.types.js';
import { validateCubeRegistration } from './report-cube.validator.js';
import { SelectionValidationError } from './report-selection.validator.js';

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
  systemReports: [
    { name: 'Orders by status', selection: { dimensions: ['status'], measures: ['total'] } },
  ],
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
  systemReports: [
    { name: 'Orders by category', selection: { dimensions: ['category'], measures: ['count'] } },
  ],
};

// Simulates a hand-written cube that omits `systemReports` despite the type
// requiring it (e.g. a literal assembled dynamically, or a bypass of strict
// typing) — the runtime guard in `validateSystemReports` must still catch it.
// `Partial<ReportCube>` (not `as unknown as`, HR-ACL-001) models "field absent at runtime".
const cubeWithOmittedSystemReports: Partial<ReportCube> = {
  key: 'test.omitted-system-reports',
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

const cubeWithEmptySystemReports: ReportCube = {
  ...validCube,
  systemReports: [],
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
  systemReports: [
    { name: 'Orders by category', selection: { dimensions: ['category'], measures: ['count'] } },
  ],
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
  systemReports: [
    { name: 'Orders by status', selection: { dimensions: ['status'], measures: ['total'] } },
  ],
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
  });

  describe('Scenario: Cube registration requires at least one systemReport (BR-REPORT: system-report-required)', () => {
    it('throws naming the cube and citing BR-REPORT when systemReports is omitted', () => {
      expect(() => validateCubeRegistration(cubeWithOmittedSystemReports as ReportCube)).toThrow(
        /does not declare any systemReports/,
      );
      expect(() => validateCubeRegistration(cubeWithOmittedSystemReports as ReportCube)).toThrow(
        /system-report-required/,
      );
      expect(() => validateCubeRegistration(cubeWithOmittedSystemReports as ReportCube)).toThrow(
        /test\.omitted-system-reports/,
      );
    });

    it('throws citing BR-REPORT when systemReports is an empty array', () => {
      expect(() => validateCubeRegistration(cubeWithEmptySystemReports)).toThrow(
        /does not declare any systemReports/,
      );
      expect(() => validateCubeRegistration(cubeWithEmptySystemReports)).toThrow(
        /system-report-required/,
      );
    });

    it('does not throw when the cube declares at least one systemReports entry', () => {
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
