import { Test } from '@nestjs/testing';
import * as fs from 'node:fs';
import * as path from 'node:path';

import { AURORA_REPORT } from './aurora-report.token.js';
import { ExecuteReportService } from './execute-report.service.js';
import type { ExecuteReportParams, ReportAccount, ReportCube } from './report-cube.types.js';
import { ReportRegistry } from './report-registry.js';

// ---------------------------------------------------------------------------
// Fixture cubes
// ---------------------------------------------------------------------------

const clientCube: ReportCube = {
  key: 'sales-by-region',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'region', expression: 'o.region', tableAlias: 'orders' }],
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
    { name: 'Test report', selection: { dimensions: ['region'], measures: ['total'] } },
  ],
};

const serverCube: ReportCube = {
  key: 'orders-by-status',
  resultMode: 'server',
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

const account: ReportAccount = {
  dTenants: ['tenant-1'],
  permissions: [],
};

const mockBuilder = {
  buildAndExecute: vi.fn().mockResolvedValue({
    columns: [{ key: 'region', type: 'dimension' }],
    rows: [['north', '100']],
    meta: { mode: 'client', total: null },
  }),
  buildOrderBy: vi.fn().mockReturnValue(''),
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ReportRegistry', () => {
  let registry: ReportRegistry;

  beforeEach(async () => {
    vi.clearAllMocks();

    // Provide AURORA_REPORT directly — both cubes in a single useValue array.
    // This mirrors what ReportEngineModule.forFeature() does internally.
    const moduleRef = await Test.createTestingModule({
      providers: [ReportRegistry, { provide: AURORA_REPORT, useValue: [clientCube, serverCube] }],
    }).compile();

    registry = moduleRef.get(ReportRegistry);
  });

  describe('Scenario: Engine resolves registered cubes at runtime', () => {
    it('finds a cube by key that was registered via the AURORA_REPORT token', () => {
      const cube = registry.findByKey('sales-by-region');
      expect(cube).toBeDefined();
      expect(cube?.key).toBe('sales-by-region');
    });

    it('returns undefined for an unknown key', () => {
      const cube = registry.findByKey('does-not-exist');
      expect(cube).toBeUndefined();
    });

    it('resolves both registered cubes independently', () => {
      expect(registry.findByKey('sales-by-region')).toBeDefined();
      expect(registry.findByKey('orders-by-status')).toBeDefined();
    });
  });
});

describe('ExecuteReportService', () => {
  describe('Scenario: Engine resolves registered cubes at runtime', () => {
    it('calls the builder with the cube resolved from the registry by key', async () => {
      const service = new ExecuteReportService(
        {
          findByKey: (key: string) => (key === 'sales-by-region' ? clientCube : undefined),
        } as any,
        { validateReportSelection: vi.fn() },
        { checkCardinality: vi.fn() },
        {
          buildPredicates: vi.fn().mockReturnValue({ predicates: [], binds: {} }),
        } as any,
        {
          execute: vi.fn().mockResolvedValue({
            columns: [{ key: 'region', type: 'dimension' }],
            rows: [['north', '100']],
            meta: { mode: 'client', total: null },
          }),
        } as any,
        null,
        mockBuilder as any,
      );

      const params: ExecuteReportParams = {};
      const selection = { dimensions: ['region'], measures: ['total'] };

      const result = await service.executeReport('sales-by-region', selection, account, params);

      expect(result).toHaveProperty('columns');
      expect(result).toHaveProperty('rows');
      expect(result).toHaveProperty('meta');
    });

    it('throws NotFoundException when the cube key is not registered', async () => {
      const service = new ExecuteReportService(
        { findByKey: () => undefined } as any,
        { validateReportSelection: vi.fn() },
        { checkCardinality: vi.fn() },
        { buildPredicates: vi.fn().mockReturnValue({ predicates: [], binds: {} }) } as any,
        { execute: vi.fn() } as any,
        null,
        mockBuilder as any,
      );

      await expect(
        service.executeReport('unknown-cube', { dimensions: [], measures: [] }, account, {}),
      ).rejects.toThrow();
    });
  });

  describe('Scenario: Engine does not import @app cube modules directly', () => {
    it('has no @app imports in engine source files (static assertion)', () => {
      const engineDir = path.join(import.meta.dirname);
      const resultModesDir = path.join(engineDir, 'result-modes');

      const rootFiles = fs
        .readdirSync(engineDir)
        .filter((f: string) => f.endsWith('.ts') && !f.endsWith('.spec.ts'));

      const resultModeFiles = fs
        .readdirSync(resultModesDir)
        .filter((f: string) => f.endsWith('.ts') && !f.endsWith('.spec.ts'))
        .map((f: string) => path.join(resultModesDir, f));

      const allFiles = [
        ...rootFiles.map((f: string) => path.join(engineDir, f)),
        ...resultModeFiles,
      ];

      for (const fullPath of allFiles) {
        const content = fs.readFileSync(fullPath, 'utf-8');
        const appImports = content.match(/from ['"]@app\//g);
        expect(appImports).toBeNull();
      }
    });
  });
});

// Static check: AURORA_REPORT token is exported
void (AURORA_REPORT satisfies string);
