/**
 * Cross-module DI tests for the `forRoot()` / `forFeature()` split (design D13).
 *
 * Problem fixed: the OLD `forFeature(cubes)` co-located AURORA_REPORT + ReportRegistry +
 * ExecuteReportService inside the SAME dynamic module instance — a cube registered by a
 * module other than the one importing `forFeature` was invisible to execute/catalog/loader.
 *
 * New shape: `forRoot()` (imported ONCE, by the reporting `@api` module) owns the single
 * registry, execution service, pool and preflight; any BC contributes cubes with
 * `forFeature([cubes])` in its OWN `@api` module — no DI relationship between the two
 * dynamic module instances required. `ReportRegistry.onModuleInit` collects every
 * `ReportCubeContribution` instance across the WHOLE application graph via
 * `DiscoveryService.getProviders()` (same mechanism as
 * `@aurora/modules/handler-registry/keyed-handler-registry.ts`).
 *
 * RED against the current static `forFeature`-only module (no `forRoot`, no
 * `ReportCubeContribution`, no cross-module discovery).
 */
import { Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ExecuteReportService } from './execute-report.service.js';
import { ReportCubeContribution } from './report-cube-contribution.js';
import type { ReportAccount, ReportCube } from './report-cube.types.js';
import { REPORT_DB_POOL } from './report-db-pool.token.js';
import { ReportEngineModule } from './report-engine.module.js';
import { ReportRegistry } from './report-registry.js';

// ---------------------------------------------------------------------------
// Fixture cubes (primaryTableAlias must appear in tenantColumns)
// ---------------------------------------------------------------------------

const cubeX: ReportCube = {
  key: 'test.cube-x',
  resultMode: 'client',
  primaryTableAlias: 'test_table',
  primaryTableSql: 'test_table t',
  dimensions: [{ key: 'dim1', expression: 't.col1', tableAlias: 'test_table' }],
  measures: [
    {
      kind: 'aggregate',
      key: 'measure1',
      expression: 't.col2',
      tableAlias: 'test_table',
      aggregateFunction: 'SUM',
    },
  ],
  tenantColumns: {
    test_table: { column: 't.tenant_id', isArray: false },
  },
  systemReports: [
    { name: 'Test report', selection: { dimensions: ['dim1'], measures: ['measure1'] } },
  ],
};

const account: ReportAccount = { dTenants: ['tenant-1'], permissions: [] };

function fakePool(): {
  query: ReturnType<typeof vi.fn>;
  end: ReturnType<typeof vi.fn>;
  ended: boolean;
} {
  return {
    // First call is ReportPreflightService's connectivity check ("SELECT current_user");
    // every call after that is the real report query, which we intentionally fail with a
    // sentinel error to prove the pipeline reached execution (not a "cube not registered").
    query: vi
      .fn()
      .mockResolvedValueOnce({ rows: [{ current_user: 'test' }] })
      .mockRejectedValue(new Error('SENTINEL_QUERY_REACHED')),
    end: vi.fn().mockResolvedValue(undefined),
    ended: false,
  };
}

// ---------------------------------------------------------------------------
// Two unrelated consumer modules — mirrors reporting's forRoot() + a sibling
// BC's forFeature() with NO import relationship between them.
// ---------------------------------------------------------------------------

@Module({ imports: [ReportEngineModule.forRoot()] })
class RootConsumerModule {}

@Module({ imports: [ReportEngineModule.forFeature([cubeX])] })
class FeatureConsumerModule {}

@Module({ imports: [RootConsumerModule, FeatureConsumerModule] })
class AppModule {}

describe('ReportEngineModule.forRoot() / forFeature() — single registry, per-BC contributions', () => {
  describe('Scenario: Engine resolves registered cubes at runtime', () => {
    it('forRoot() in one module + forFeature() in an unrelated module resolve ONE ReportRegistry that finds the contributed cube', async () => {
      const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(REPORT_DB_POOL)
        .useValue(fakePool())
        .compile();

      await moduleRef.init();

      const registry = moduleRef.get(ReportRegistry);
      const found = registry.findByKey(cubeX.key);

      expect(found).toBeDefined();
      expect(found?.key).toBe(cubeX.key);

      await moduleRef.close();
    });

    it('ExecuteReportService (resolved from forRoot()) executes a cube contributed by an unrelated forFeature() module', async () => {
      const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(REPORT_DB_POOL)
        .useValue(fakePool())
        .compile();

      await moduleRef.init();

      const service = moduleRef.get(ExecuteReportService);

      // Reaches the sentinel-failing real query — proves cube resolution, validation,
      // cardinality, tenant scoping and compilation all succeeded first. A registry that
      // failed to see the cross-module cube would instead reject with NotFoundException
      // ("is not registered").
      await expect(
        service.executeReport(
          cubeX.key,
          { dimensions: ['dim1'], measures: ['measure1'] },
          account,
          {},
        ),
      ).rejects.toThrow(/SENTINEL_QUERY_REACHED/);

      await moduleRef.close();
    });
  });

  describe('Scenario: Duplicate cube key across bounded contexts fails the boot', () => {
    it('two forFeature() contributions from different modules declaring the same key throw naming it', async () => {
      const duplicateKey = 'test.duplicate-key';
      const cubeA: ReportCube = { ...cubeX, key: duplicateKey };
      const cubeB: ReportCube = { ...cubeX, key: duplicateKey };

      @Module({ imports: [ReportEngineModule.forFeature([cubeA])] })
      class FeatureModuleA {}

      @Module({ imports: [ReportEngineModule.forFeature([cubeB])] })
      class FeatureModuleB {}

      @Module({ imports: [ReportEngineModule.forRoot(), FeatureModuleA, FeatureModuleB] })
      class DuplicateAppModule {}

      const moduleRef = await Test.createTestingModule({ imports: [DuplicateAppModule] })
        .overrideProvider(REPORT_DB_POOL)
        .useValue(fakePool())
        .compile();

      await expect(moduleRef.init()).rejects.toThrow(new RegExp(duplicateKey.replace('.', '\\.')));
    });
  });

  describe('Scenario: Feature module alone does not create a registry', () => {
    it('forFeature() alone provides no ReportRegistry, ExecuteReportService or read-only pool', async () => {
      const moduleRef = await Test.createTestingModule({
        imports: [ReportEngineModule.forFeature([cubeX])],
      }).compile();

      expect(() => moduleRef.get(ReportRegistry)).toThrow();
      expect(() => moduleRef.get(ExecuteReportService)).toThrow();
      expect(() => moduleRef.get(REPORT_DB_POOL)).toThrow();
    });

    it('forFeature() still validates each cube at module-definition time (fail fast)', () => {
      const invalidCube: ReportCube = {
        key: 'bad.cube',
        resultMode: 'client',
        primaryTableAlias: 'some_table',
        primaryTableSql: 'some_table s',
        dimensions: [],
        measures: [],
        tenantColumns: {},
        systemReports: [],
      };

      expect(() => ReportEngineModule.forFeature([invalidCube])).toThrow(
        /does not declare any systemReports/,
      );
    });
  });

  describe('Scenario: ReportCubeContribution marker + application shutdown', () => {
    it('ReportCubeContribution wraps the exact cubes array passed to forFeature()', () => {
      const contribution = new ReportCubeContribution([cubeX]);
      expect(contribution.cubes).toEqual([cubeX]);
    });

    it('ends the report pg.Pool on application shutdown (exits cleanly, no leaked sockets)', async () => {
      const pool = { end: vi.fn().mockResolvedValue(undefined), ended: false };
      const moduleInstance = new ReportEngineModule(pool as never);

      await moduleInstance.onApplicationShutdown();

      expect(pool.end).toHaveBeenCalledTimes(1);
    });

    it('shutdown is a no-op when the pool is already ended (no double-end crash)', async () => {
      const pool = { end: vi.fn().mockResolvedValue(undefined), ended: true };
      const moduleInstance = new ReportEngineModule(pool as never);

      await moduleInstance.onApplicationShutdown();

      expect(pool.end).not.toHaveBeenCalled();
    });
  });
});
