import { UnauthorizedException } from '@nestjs/common';

import type { ReportAccount, ReportCube } from './report-cube.types.js';
import { ReportTenantScoper } from './report-tenant.scoper.js';

// ---------------------------------------------------------------------------
// Fixture cubes
// ---------------------------------------------------------------------------

/** Cube with a scalar (non-array) tenant column on the primary table. */
const scalarTenantCube: ReportCube = {
  key: 'test.scalar-tenant',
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
    orders: { column: 'o.tenant_id', isArray: false },
  },
  systemReports: [
    { name: 'Test report', selection: { dimensions: ['status'], measures: ['total'] } },
  ],
};

/** Cube with an array (uuid[]) tenant column on the primary table. */
const arrayTenantCube: ReportCube = {
  key: 'test.array-tenant',
  resultMode: 'client',
  primaryTableAlias: 'products',
  primaryTableSql: 'products p',
  dimensions: [{ key: 'category', expression: 'p.category', tableAlias: 'products' }],
  measures: [
    {
      kind: 'aggregate',
      key: 'count',
      expression: '*',
      tableAlias: 'products',
      aggregateFunction: 'COUNT',
    },
  ],
  tenantColumns: {
    products: { column: 'p.tenant_ids', isArray: true },
  },
  systemReports: [
    { name: 'Test report', selection: { dimensions: ['category'], measures: ['count'] } },
  ],
};

/** Cube with a nullable array tenant column (NULL = visible to all). */
const nullableArrayTenantCube: ReportCube = {
  key: 'test.nullable-array-tenant',
  resultMode: 'client',
  primaryTableAlias: 'reports',
  primaryTableSql: 'reports r',
  dimensions: [{ key: 'name', expression: 'r.name', tableAlias: 'reports' }],
  measures: [
    {
      kind: 'aggregate',
      key: 'count',
      expression: '*',
      tableAlias: 'reports',
      aggregateFunction: 'COUNT',
    },
  ],
  tenantColumns: {
    reports: { column: 'r.tenant_ids', isArray: true, nullable: true },
  },
  systemReports: [
    { name: 'Test report', selection: { dimensions: ['name'], measures: ['count'] } },
  ],
};

/** Cube with a nullable SCALAR tenant column (NULL = visible to all, global row). */
const nullableScalarTenantCube: ReportCube = {
  key: 'test.nullable-scalar-tenant',
  resultMode: 'client',
  primaryTableAlias: 'catalog_items',
  primaryTableSql: 'catalog_items c',
  dimensions: [{ key: 'name', expression: 'c.name', tableAlias: 'catalog_items' }],
  measures: [
    {
      kind: 'aggregate',
      key: 'count',
      expression: '*',
      tableAlias: 'catalog_items',
      aggregateFunction: 'COUNT',
    },
  ],
  tenantColumns: {
    catalog_items: { column: 'c.tenant_id', isArray: false, nullable: true },
  },
  systemReports: [
    { name: 'Test report', selection: { dimensions: ['name'], measures: ['count'] } },
  ],
};

/** Cube joining two tables each with their own tenant columns. */
const twoTableCube: ReportCube = {
  key: 'test.two-table',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [
    { key: 'status', expression: 'o.status', tableAlias: 'orders' },
    { key: 'category', expression: 'p.category', tableAlias: 'products' },
  ],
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
    orders: { column: 'o.tenant_id', isArray: false },
    products: { column: 'p.tenant_id', isArray: false },
  },
  systemReports: [
    { name: 'Test report', selection: { dimensions: ['status'], measures: ['count'] } },
  ],
};

/**
 * Cube with a primary table + TWO joins, but only the PRIMARY alias carries a
 * tenantColumns entry — mirrors the real `accounts-by-role` shape (D1: an entry per
 * alias is optional; a predicate on the primary table already scopes every joined row).
 */
const primaryPlusTwoJoinsOneEntryCube: ReportCube = {
  key: 'test.primary-plus-two-joins-one-entry',
  resultMode: 'client',
  primaryTableAlias: 'acc',
  primaryTableSql: 'iam_account acc',
  dimensions: [{ key: 'role', expression: 'r.name', tableAlias: 'r' }],
  measures: [
    {
      kind: 'aggregate',
      key: 'total',
      expression: '*',
      tableAlias: 'acc',
      aggregateFunction: 'COUNT',
    },
  ],
  joins: [
    {
      tableAlias: 'ra',
      sql: 'INNER JOIN role_account ra ON ra.account_id = acc.id',
      type: 'inner',
      cardinality: 'many',
    },
    {
      tableAlias: 'r',
      sql: 'INNER JOIN role r ON r.id = ra.role_id',
      type: 'inner',
      cardinality: 'one',
    },
  ],
  tenantColumns: {
    // ONLY the primary alias — `ra` and `r` declare NO entry.
    acc: { column: 'acc.tenant_id', isArray: false },
  },
  systemReports: [
    { name: 'Test report', selection: { dimensions: ['role'], measures: ['total'] } },
  ],
};

const account: ReportAccount = {
  dTenants: ['tenant-uuid-1', 'tenant-uuid-2'],
  permissions: [],
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ReportTenantScoper', () => {
  let scoper: ReportTenantScoper;

  beforeEach(() => {
    scoper = new ReportTenantScoper();
  });

  describe('Scenario: Scalar tenant column generates ANY predicate (Sequelize-compatible)', () => {
    it('returns a WHERE predicate using = ANY(:bind) for isArray=false columns', () => {
      // Fix for correctness bug: `col IN (:bind)` does NOT expand arrays in Sequelize
      // bind mode — the driver sends the array as a single value, not a list.
      // `col = ANY(:bind)` works correctly with a bound array in PostgreSQL.
      const result = scoper.buildPredicates(scalarTenantCube, account);

      expect(result.predicates).toHaveLength(1);
      expect(result.predicates[0]).toContain('= ANY(');
      expect(result.predicates[0]).toContain('o.tenant_id');
    });

    it('includes the bind parameter key in the predicate string', () => {
      const result = scoper.buildPredicates(scalarTenantCube, account);

      // The predicate must reference a bind key ($name, Sequelize bind syntax), not raw values
      expect(result.predicates[0]).toMatch(/\$\w+/);
    });

    it('puts the dTenants array in the bind map — works with multiple accessible tenants', () => {
      const multiTenantAccount: ReportAccount = {
        dTenants: ['tenant-uuid-1', 'tenant-uuid-2', 'tenant-uuid-3'],
        permissions: [],
      };
      const result = scoper.buildPredicates(scalarTenantCube, multiTenantAccount);

      const bindValues = Object.values(result.binds);
      expect(bindValues).toHaveLength(1);
      // The full array must be passed as the bind value — not just the first element
      expect(bindValues[0]).toEqual(multiTenantAccount.dTenants);
      expect((bindValues[0] as string[]).length).toBe(3);
    });
  });

  describe('Scenario: Array tenant column generates overlap predicate', () => {
    it('returns a WHERE predicate using && for isArray=true columns', () => {
      const result = scoper.buildPredicates(arrayTenantCube, account);

      expect(result.predicates).toHaveLength(1);
      expect(result.predicates[0]).toContain('&&');
      expect(result.predicates[0]).toContain('p.tenant_ids');
    });

    it('W1: array predicate is col && :bind (no ARRAY[] wrapper that causes uuid[][])', () => {
      // Bug: old code emitted `col && ARRAY[:bind]`. When Sequelize binds a JS array
      // to that placeholder, Postgres sees uuid[] && uuid[][] — a type mismatch error.
      // Design D3 specifies `tenant_col && :dTenants` with the array bound directly.
      const result = scoper.buildPredicates(arrayTenantCube, account);

      expect(result.predicates[0]).not.toContain('ARRAY[');
      // Exact shape from design.md D3: col && $bindKey (Sequelize bind syntax)
      expect(result.predicates[0]).toMatch(/p\.tenant_ids\s*&&\s*\$\w+/);
    });
  });

  describe('IS NULL OR && branch when the column is declared nullable', () => {
    it('includes IS NULL OR in the predicate for nullable array columns', () => {
      const result = scoper.buildPredicates(nullableArrayTenantCube, account);

      expect(result.predicates[0]).toContain('IS NULL');
      expect(result.predicates[0]).toContain('&&');
    });
  });

  describe('Scenario: nullable SCALAR tenant column also gets the IS NULL OR branch (bug fix)', () => {
    it('includes IS NULL OR in the predicate for a scalar column declared nullable:true', () => {
      // Bug: the scalar (isArray=false) branch ignored `nullable` entirely and always
      // emitted a bare `col = ANY($bind)`, excluding global (NULL) rows from the
      // result even when the cube declares them as visible-to-everyone. This
      // silently hides data (fails closed, no leak, but wrong) — the array branch
      // already handles this correctly; the scalar branch must mirror it.
      const result = scoper.buildPredicates(nullableScalarTenantCube, account);

      expect(result.predicates[0]).toContain('IS NULL');
      expect(result.predicates[0]).toContain('= ANY(');
      expect(result.predicates[0]).toContain('c.tenant_id');
    });

    it('does NOT include IS NULL OR for a scalar column declared nullable:false (unchanged fail-closed behavior)', () => {
      const result = scoper.buildPredicates(scalarTenantCube, account);

      expect(result.predicates[0]).not.toContain('IS NULL');
      expect(result.predicates[0]).toContain('= ANY(');
    });
  });

  describe('Scenario: Tenant predicate applied to every joined table', () => {
    it('returns one predicate per table (primary + each join) in a two-table cube', () => {
      const result = scoper.buildPredicates(twoTableCube, account);

      expect(result.predicates).toHaveLength(2);
    });

    it('each table alias has its own predicate referencing its own tenant column', () => {
      const result = scoper.buildPredicates(twoTableCube, account);

      const allPredicates = result.predicates.join(' ');
      expect(allPredicates).toContain('o.tenant_id');
      expect(allPredicates).toContain('p.tenant_id');
    });

    it('F5 (test quality, D1): primary + two joins with ONE tenantColumns entry emits exactly one predicate', () => {
      const result = scoper.buildPredicates(primaryPlusTwoJoinsOneEntryCube, account);

      expect(result.predicates).toHaveLength(1);
      expect(result.predicates[0]).toContain('acc.tenant_id');
    });
  });

  describe('Scenario: Unauthenticated call is rejected before SQL execution', () => {
    it('throws UnauthorizedException when account is null', () => {
      expect(() => scoper.buildPredicates(scalarTenantCube, null)).toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException when account is undefined', () => {
      expect(() =>
        scoper.buildPredicates(scalarTenantCube, undefined as unknown as ReportAccount),
      ).toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException when dTenants is empty (empty tenant set means no access)', () => {
      const emptyAccount: ReportAccount = { dTenants: [], permissions: [] };
      expect(() => scoper.buildPredicates(scalarTenantCube, emptyAccount)).toThrow(
        UnauthorizedException,
      );
    });
  });
});
