import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import * as fs from 'node:fs';
import * as path from 'node:path';

import { ExecuteReportService } from './execute-report.service.js';
import type { ExecuteReportParams, ReportAccount, ReportCube } from './report-cube.types.js';
import { ReportCubeContribution } from './report-cube-contribution.js';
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
// Helper: one `ReportCubeContribution` per module, mirroring how each BC's
// `@api` module provides its own contribution via `ReportEngineModule.forFeature`.
// `ReportRegistry` never imports these modules — `DiscoveryService` finds their
// providers across the WHOLE application graph regardless of the import chain
// (same mechanism as `@aurora/modules/handler-registry/keyed-handler-registry.ts`).
// ---------------------------------------------------------------------------

function contributionModule(cubes: ReportCube[]): new () => unknown {
  @Module({
    providers: [{ provide: ReportCubeContribution, useValue: new ReportCubeContribution(cubes) }],
    exports: [ReportCubeContribution],
  })
  class ContributionModule {}

  return ContributionModule;
}

async function buildRegistry(cubeGroups: ReportCube[][]) {
  const moduleRef = await Test.createTestingModule({
    imports: [DiscoveryModule, ...cubeGroups.map((cubes) => contributionModule(cubes))],
    providers: [ReportRegistry],
  }).compile();

  return moduleRef;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ReportRegistry', () => {
  describe('Scenario: Engine resolves registered cubes at runtime', () => {
    it('finds a cube contributed via a ReportCubeContribution in an unrelated module', async () => {
      const moduleRef = await buildRegistry([[clientCube, serverCube]]);
      await moduleRef.init();

      const registry = moduleRef.get(ReportRegistry);
      const cube = registry.findByKey('sales-by-region');
      expect(cube).toBeDefined();
      expect(cube?.key).toBe('sales-by-region');

      await moduleRef.close();
    });

    it('returns undefined for an unknown key', async () => {
      const moduleRef = await buildRegistry([[clientCube]]);
      await moduleRef.init();

      const registry = moduleRef.get(ReportRegistry);
      expect(registry.findByKey('does-not-exist')).toBeUndefined();

      await moduleRef.close();
    });

    it('resolves cubes contributed from TWO separate modules', async () => {
      const moduleRef = await buildRegistry([[clientCube], [serverCube]]);
      await moduleRef.init();

      const registry = moduleRef.get(ReportRegistry);
      expect(registry.findByKey('sales-by-region')).toBeDefined();
      expect(registry.findByKey('orders-by-status')).toBeDefined();
      expect(registry.listAll()).toHaveLength(2);

      await moduleRef.close();
    });

    it('returns an empty registry when no module contributes any cube', async () => {
      const moduleRef = await buildRegistry([]);
      await moduleRef.init();

      const registry = moduleRef.get(ReportRegistry);
      expect(registry.listAll()).toEqual([]);

      await moduleRef.close();
    });
  });

  describe('Scenario: Duplicate cube key across bounded contexts fails the boot', () => {
    it('throws naming the key when two modules contribute cubes with the same key', async () => {
      const duplicate: ReportCube = { ...serverCube, key: clientCube.key };
      const moduleRef = await buildRegistry([[clientCube], [duplicate]]);

      await expect(moduleRef.init()).rejects.toThrow(
        new RegExp(clientCube.key.replace(/[.-]/g, '\\$&')),
      );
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
