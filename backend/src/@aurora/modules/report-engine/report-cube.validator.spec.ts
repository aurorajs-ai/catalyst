import type { ReportCube } from './report-cube.types';
import { validateCubeRegistration } from './report-cube.validator';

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
});
