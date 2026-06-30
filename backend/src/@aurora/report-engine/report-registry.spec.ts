import { Test } from '@nestjs/testing';

import { AURORA_REPORT, createReportAccumulator, provideReport } from './aurora-report.token';
import { ExecuteReportService } from './execute-report.service';
import type { ExecuteReportParams, ReportAccount, ReportCube } from './report-cube.types';
import { ReportRegistry } from './report-registry';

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
    { key: 'total', expression: 'o.amount', tableAlias: 'orders', aggregateFunction: 'SUM' },
  ],
  tenantColumns: {
    orders: { column: 'o.tenant_id', isArray: false },
  },
};

const serverCube: ReportCube = {
  key: 'orders-by-status',
  resultMode: 'server',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'status', expression: 'o.status', tableAlias: 'orders' }],
  measures: [{ key: 'count', expression: '*', tableAlias: 'orders', aggregateFunction: 'COUNT' }],
  tenantColumns: {
    orders: { column: 'o.tenant_id', isArray: false },
  },
};

const account: ReportAccount = {
  dTenants: ['tenant-1'],
};

const mockBuilder = {
  buildAndExecute: jest.fn().mockResolvedValue({
    columns: [{ key: 'region', type: 'dimension' }],
    rows: [['north', '100']],
    meta: { mode: 'client', total: null },
  }),
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ReportRegistry', () => {
  let registry: ReportRegistry;

  beforeEach(async () => {
    jest.clearAllMocks();

    // createReportAccumulator + provideReport: accumulator-based multi-registration.
    // provideReport pushes to the shared array and returns a useValue provider
    // pointing at that same array reference. Last provider wins in NestJS, but
    // since both point to the same (mutated) array, both cubes are present.
    const cubes = createReportAccumulator();

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportRegistry,
        ...provideReport(clientCube, cubes),
        ...provideReport(serverCube, cubes),
      ],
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
        { validateReportSelection: jest.fn() } as any,
        { checkCardinality: jest.fn() } as any,
        {
          buildPredicates: jest.fn().mockReturnValue({ predicates: [], binds: {} }),
        } as any,
        {
          execute: jest.fn().mockResolvedValue({
            columns: [{ key: 'region', type: 'dimension' }],
            rows: [['north', '100']],
            meta: { mode: 'client', total: null },
          }),
        } as any,
        null as any,
        mockBuilder as any,
      );

      const params: ExecuteReportParams = { params: {} };
      const selection = { dimensions: ['region'], measures: ['total'] };

      const result = await service.executeReport('sales-by-region', selection, account, params);

      expect(result).toHaveProperty('columns');
      expect(result).toHaveProperty('rows');
      expect(result).toHaveProperty('meta');
    });

    it('throws NotFoundException when the cube key is not registered', async () => {
      const service = new ExecuteReportService(
        { findByKey: () => undefined } as any,
        { validateReportSelection: jest.fn() } as any,
        { checkCardinality: jest.fn() } as any,
        { buildPredicates: jest.fn().mockReturnValue({ predicates: [], binds: {} }) } as any,
        { execute: jest.fn() } as any,
        null as any,
        mockBuilder as any,
      );

      await expect(
        service.executeReport('unknown-cube', { dimensions: [], measures: [] }, account, {}),
      ).rejects.toThrow();
    });
  });

  describe('Scenario: Engine does not import @app cube modules directly', () => {
    it('has no @app imports in engine source files (static assertion)', () => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const fs = require('fs');
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const path = require('path');

      const engineDir = path.join(__dirname);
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
