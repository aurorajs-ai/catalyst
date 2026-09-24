/**
 * Cross-module DI test for ReportEngineModule.forFeature().
 *
 * This test reproduces the bug described in the DI cross-module diagnosis:
 *   - ReportRegistry (inside ReportEngineModule) injects @Optional() AURORA_REPORT.
 *   - If AURORA_REPORT is provided in the IMPORTING module (e.g. ReportingModule)
 *     instead of inside ReportEngineModule, NestJS encapsulation means ReportRegistry
 *     receives null — the cube is invisible to the registry.
 *
 * The fix: ReportEngineModule.forFeature(cubes) co-locates AURORA_REPORT and
 * ReportRegistry in the SAME DI scope, so the registry sees the cubes.
 *
 * RED test: this test FAILS against the current static @Module({}) because
 * forFeature() does not exist yet.
 * GREEN test: passes once forFeature() is implemented.
 */
import { Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import type { ReportCube } from './report-cube.types.js';
import { ReportEngineModule } from './report-engine.module.js';
import { ReportRegistry } from './report-registry.js';

// ---------------------------------------------------------------------------
// Minimal valid cube (primaryTableAlias must appear in tenantColumns)
// ---------------------------------------------------------------------------

const fakeCube: ReportCube = {
  key: 'test.cross-module-cube',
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

// ---------------------------------------------------------------------------
// Simulated consumer module — mirrors how ReportingModule imports the engine
// ---------------------------------------------------------------------------

@Module({
  imports: [ReportEngineModule.forFeature([fakeCube])],
})
class ConsumerModule {}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ReportEngineModule.forFeature — cross-module DI scope', () => {
  it('exports ReportRegistry that can find the cube registered via forFeature()', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ConsumerModule],
    }).compile();

    const registry = moduleRef.get(ReportRegistry);
    const found = registry.findByKey('test.cross-module-cube');

    expect(found).toBeDefined();
    expect(found?.key).toBe('test.cross-module-cube');
  });

  it('registry returns undefined for a cube that was NOT registered', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ConsumerModule],
    }).compile();

    const registry = moduleRef.get(ReportRegistry);
    expect(registry.findByKey('not-registered-cube')).toBeUndefined();
  });

  it('validates cube at registration time — throws for a cube declaring zero systemReports', async () => {
    const invalidCube: ReportCube = {
      key: 'bad.cube',
      resultMode: 'client',
      primaryTableAlias: 'some_table',
      primaryTableSql: 'some_table s',
      dimensions: [],
      measures: [],
      // D1: tenantColumns MAY be empty — no longer the violation this test exercises.
      tenantColumns: {},
      // A cube with zero declared systemReports still fails registration (BR-REPORT:
      // system-report-required) — forFeature must still throw synchronously.
      systemReports: [],
    };

    expect(() => ReportEngineModule.forFeature([invalidCube])).toThrow(
      /does not declare any systemReports/,
    );
  });

  it('ends the report pg.Pool on application shutdown (exits cleanly, no leaked sockets)', async () => {
    // The report pool is the engine's OWN connection (separate read-only
    // credentials); without teardown its sockets keep the Node event loop
    // alive after app.close(), hanging the test run. Mirrors DrizzleConfigModule's teardown.
    const fakePool = { end: vi.fn().mockResolvedValue(undefined), ended: false };
    const moduleInstance = new ReportEngineModule(fakePool as never);

    await moduleInstance.onApplicationShutdown();

    expect(fakePool.end).toHaveBeenCalledTimes(1);
  });

  it('shutdown is a no-op when the pool is already ended (no double-end crash)', async () => {
    const fakePool = { end: vi.fn().mockResolvedValue(undefined), ended: true };
    const moduleInstance = new ReportEngineModule(fakePool as never);

    await moduleInstance.onApplicationShutdown();

    expect(fakePool.end).not.toHaveBeenCalled();
  });
});
