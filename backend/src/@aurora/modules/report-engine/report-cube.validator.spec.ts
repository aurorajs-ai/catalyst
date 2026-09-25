import { CardinalityError } from './report-cardinality.guard.js';
import type { CubeFilter, ReportCube } from './report-cube.types.js';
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
    {
      kind: 'aggregate',
      key: 'total',
      expression: 'o.amount',
      tableAlias: 'orders',
      aggregateFunction: 'SUM',
    },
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
  measures: [
    {
      kind: 'aggregate',
      key: 'count',
      expression: '*',
      tableAlias: 'orders',
      aggregateFunction: 'COUNT',
    },
  ],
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
    {
      kind: 'aggregate',
      key: 'total',
      expression: 'o.amount',
      tableAlias: 'orders',
      aggregateFunction: 'SUM',
    },
  ],
  tenantColumns: {
    orders: { column: 'tenant_id', isArray: false },
  },
};

const cubeWithEmptySystemReports: ReportCube = {
  ...validCube,
  systemReports: [],
};

// D1: tenantColumns MAY omit any alias — an entry is declared exactly for the
// tables that carry a tenant column. A cube with NO entries at all still registers.
const cubeWithEmptyTenantColumns: ReportCube = {
  key: 'test.no-tenant-columns',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'category', expression: 'p.category', tableAlias: 'products' }],
  measures: [
    {
      kind: 'aggregate',
      key: 'count',
      expression: '*',
      tableAlias: 'orders',
      aggregateFunction: 'COUNT',
    },
  ],
  joins: [
    {
      tableAlias: 'products',
      sql: 'LEFT JOIN products p ON p.id = o.product_id',
      type: 'left',
      cardinality: 'one',
    },
  ],
  tenantColumns: {},
  systemReports: [
    { name: 'Orders by category', selection: { dimensions: ['category'], measures: ['count'] } },
  ],
};

// D1: a cube may declare a tenantColumns entry for only SOME of its tables
// (e.g. only the primary table) — registration still succeeds.
const cubeWithPartialTenantColumns: ReportCube = {
  key: 'test.partial-tenant',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'category', expression: 'p.category', tableAlias: 'products' }],
  measures: [
    {
      kind: 'aggregate',
      key: 'count',
      expression: '*',
      tableAlias: 'orders',
      aggregateFunction: 'COUNT',
    },
  ],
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
    // 'products' has no tenant column of its own — no entry, no throw (D1).
  },
  systemReports: [
    { name: 'Orders by category', selection: { dimensions: ['category'], measures: ['count'] } },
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
    {
      kind: 'aggregate',
      key: 'total',
      expression: 'o.amount',
      tableAlias: 'orders',
      aggregateFunction: 'SUM',
    },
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
  describe('Scenario: Cube without tenant column entries registers (D1)', () => {
    it('does not throw for a cube declared with tenantColumns: {}', () => {
      expect(() => validateCubeRegistration(cubeWithEmptyTenantColumns)).not.toThrow();
    });
  });

  describe('Scenario: Cube with a partial tenantColumns map registers (D1)', () => {
    it('does not throw when only the primary table alias has a tenantColumns entry', () => {
      expect(() => validateCubeRegistration(cubeWithPartialTenantColumns)).not.toThrow();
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

  describe('Scenario: Colliding keys reject registration', () => {
    it('throws naming the cube and the duplicated key when a dimension and a declared filter share a key', () => {
      const cubeWithCollidingKeys: ReportCube = {
        ...validCube,
        filters: [
          {
            key: 'status',
            label: 'Status',
            widget: 'dateRange',
            operators: ['within'],
            target: { kind: 'interval', startSql: 'o.start_at', endSql: 'o.end_at' },
          },
        ],
      };

      expect(() => validateCubeRegistration(cubeWithCollidingKeys)).toThrow(/test\.valid/);
      expect(() => validateCubeRegistration(cubeWithCollidingKeys)).toThrow(/status/);
    });

    it('throws naming the duplicated key when a dimension and a measure share a key', () => {
      const cubeWithCollidingDimAndMeasure: ReportCube = {
        key: 'test.dim-measure-collision',
        resultMode: 'client',
        primaryTableAlias: 'orders',
        primaryTableSql: 'orders o',
        dimensions: [{ key: 'total', expression: 'o.status', tableAlias: 'orders' }],
        measures: [
          {
            kind: 'aggregate',
            key: 'total',
            expression: 'o.amount',
            tableAlias: 'orders',
            aggregateFunction: 'SUM',
          },
        ],
        tenantColumns: {},
        systemReports: [
          { name: 'Colliding report', selection: { dimensions: ['total'], measures: [] } },
        ],
      };

      expect(() => validateCubeRegistration(cubeWithCollidingDimAndMeasure)).toThrow(
        /test\.dim-measure-collision/,
      );
      expect(() => validateCubeRegistration(cubeWithCollidingDimAndMeasure)).toThrow(/total/);
    });
  });

  describe('Scenario: Ratio measures validated at registration (D7)', () => {
    const baseRatioCube: ReportCube = {
      ...validCube,
      measures: [
        {
          kind: 'aggregate',
          key: 'kilos',
          expression: 'evt.weight',
          tableAlias: 'orders',
          aggregateFunction: 'SUM',
        },
        {
          kind: 'aggregate',
          key: 'hours',
          expression: 'evt.duration',
          tableAlias: 'orders',
          aggregateFunction: 'SUM',
        },
      ],
      systemReports: [
        { name: 'Ratio report', selection: { dimensions: ['status'], measures: ['kilos'] } },
      ],
    };

    it('accepts a ratio measure whose numerator and denominator are aggregate measures', () => {
      const cube: ReportCube = {
        ...baseRatioCube,
        measures: [
          ...baseRatioCube.measures,
          { kind: 'ratio', key: 'kg_per_hour', numerator: 'kilos', denominator: 'hours' },
        ],
      };

      expect(() => validateCubeRegistration(cube)).not.toThrow();
    });

    it('throws naming the cube, the ratio key, and the missing key when a ratio references an unknown measure', () => {
      const cube: ReportCube = {
        ...baseRatioCube,
        measures: [
          ...baseRatioCube.measures,
          { kind: 'ratio', key: 'kg_per_hour', numerator: 'kilos', denominator: 'ghost_measure' },
        ],
      };

      expect(() => validateCubeRegistration(cube)).toThrow(/test\.valid/);
      expect(() => validateCubeRegistration(cube)).toThrow(/kg_per_hour/);
      expect(() => validateCubeRegistration(cube)).toThrow(/ghost_measure/);
    });

    it('throws naming the cube and the ratio key when a ratio references another ratio', () => {
      const cube: ReportCube = {
        ...baseRatioCube,
        measures: [
          ...baseRatioCube.measures,
          { kind: 'ratio', key: 'kg_per_hour', numerator: 'kilos', denominator: 'hours' },
          { kind: 'ratio', key: 'double_ratio', numerator: 'kg_per_hour', denominator: 'hours' },
        ],
      };

      expect(() => validateCubeRegistration(cube)).toThrow(/test\.valid/);
      expect(() => validateCubeRegistration(cube)).toThrow(/double_ratio/);
    });
  });

  describe('Scenario: Declared cube filters validated at registration', () => {
    it('throws naming the cube, the filter key and the operator when the operator does not accept the target kind', () => {
      const filter: CubeFilter = {
        key: 'period',
        label: 'Periodo',
        widget: 'dateRange',
        operators: ['eq'],
        target: { kind: 'interval', startSql: 'o.start_at', endSql: 'o.end_at' },
      };
      const cube: ReportCube = { ...validCube, filters: [filter] };

      expect(() => validateCubeRegistration(cube)).toThrow(/test\.valid/);
      expect(() => validateCubeRegistration(cube)).toThrow(/period/);
      expect(() => validateCubeRegistration(cube)).toThrow(/eq/);
    });

    it('throws naming the cube and the filter key when a dateRange filter does not list within', () => {
      const filter: CubeFilter = {
        key: 'period',
        label: 'Periodo',
        widget: 'dateRange',
        operators: [],
        target: { kind: 'interval', startSql: 'o.start_at', endSql: 'o.end_at' },
      };
      const cube: ReportCube = { ...validCube, filters: [filter] };

      expect(() => validateCubeRegistration(cube)).toThrow(/test\.valid/);
      expect(() => validateCubeRegistration(cube)).toThrow(/period/);
    });

    it('does not throw for a well-formed dateRange declared filter', () => {
      const filter: CubeFilter = {
        key: 'period',
        label: 'Periodo',
        widget: 'dateRange',
        operators: ['within'],
        target: { kind: 'interval', startSql: 'o.start_at', endSql: 'o.end_at' },
      };
      const cube: ReportCube = { ...validCube, filters: [filter] };

      expect(() => validateCubeRegistration(cube)).not.toThrow();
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

    it('F5 (test quality): a systemReports filter with a disallowed operator fails registration', () => {
      // 'status' is a DIMENSION — only 'eq' is allowed. 'gte' targets a measure/HAVING
      // context, so declaring it on a dimension filter must fail at cube registration,
      // through the SAME whitelist check the runtime applies (validateReportSelection).
      const cubeWithBadSystemReportFilter: ReportCube = {
        ...validCube,
        systemReports: [
          {
            name: 'Orders by status (bad filter)',
            selection: {
              dimensions: ['status'],
              measures: ['total'],
              filters: [{ id: 'status', operator: 'gte', value: { text: 'shipped' } }],
            },
          },
        ],
      };

      const caught = captureThrownError(() =>
        validateCubeRegistration(cubeWithBadSystemReportFilter),
      );

      // 'gte' targets a measure/HAVING context — this is an "operator not allowed for
      // its target" violation (assertOperatorAllowed), not an "unknown field" one
      // (SelectionValidationError), so the cause is a plain Error naming both.
      expect(caught.message).toMatch(/status/);
      expect(caught.message).toMatch(/gte/);
      expect(caught.message).toMatch(/Orders by status \(bad filter\)/);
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
