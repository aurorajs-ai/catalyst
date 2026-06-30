/**
 * Unit tests for ReportingSystemReportsSeeder — orphan cleanup (Change 3).
 *
 * TDD: these tests were written RED before the orphan-deletion logic was added
 * to onApplicationBootstrap. They drove the implementation of the cleanup step.
 *
 * Scenarios:
 *   - Given one registered cube X and two system rows [X, orphan],
 *     after bootstrap the orphan row is deleted and the registered one is kept.
 *   - Given one registered cube X and only [X] in the database,
 *     no deletion happens.
 *   - Given zero cubes registered, no deletion and no seeding happens
 *     (early-exit branch).
 */
// Import from the report-engine sub-barrel — avoids the ESM-heavy authentication
// chain that @aurora/modules (parent barrel) transitively includes via @aurora/modules/index.ts.
import { AURORA_REPORT } from '@aurora/modules';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ReportingSystemReportsSeeder } from './reporting-system-reports.seed';

// ──────────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────────

const makeCube = (key: string) => ({
  key,
  resultMode: 'client' as const,
  primaryTableAlias: 'tbl',
  primaryTableSql: 'some_table tbl',
  dimensions: [{ key: 'dim1', expression: 'tbl.dim1', tableAlias: 'tbl' }],
  measures: [
    { key: 'measure1', expression: '*', tableAlias: 'tbl', aggregateFunction: 'COUNT' as const },
  ],
  tenantColumns: { tbl: { column: 'tbl.tenant_id', isArray: false } },
});

const makeSystemRow = (definitionKey: string, id = `id-${definitionKey}`) => ({
  id,
  definitionKey,
  isSystem: true,
});

// ──────────────────────────────────────────────────────────────────────────────
// Build the seeder with injectable service mocks
// ──────────────────────────────────────────────────────────────────────────────

async function buildSeeder(
  cubes: ReturnType<typeof makeCube>[] | null,
  mockFindService: { main: jest.Mock },
  mockCreateService: { main: jest.Mock },
  mockGetService: { main: jest.Mock },
  mockDeleteService: { main: jest.Mock },
): Promise<ReportingSystemReportsSeeder> {
  const moduleRef = await Test.createTestingModule({
    providers: [
      ReportingSystemReportsSeeder,
      {
        provide: AURORA_REPORT,
        useValue: cubes,
      },
      {
        provide: 'REPORTING_CREATE_REPORT_SERVICE',
        useValue: mockCreateService,
      },
      {
        provide: 'REPORTING_FIND_REPORT_SERVICE',
        useValue: mockFindService,
      },
      {
        provide: 'REPORTING_GET_REPORTS_SERVICE',
        useValue: mockGetService,
      },
      {
        provide: 'REPORTING_DELETE_REPORTS_SERVICE',
        useValue: mockDeleteService,
      },
    ],
  }).compile();

  // Silence logger noise in tests
  jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
  jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

  return moduleRef.get(ReportingSystemReportsSeeder);
}

// ──────────────────────────────────────────────────────────────────────────────
// Tests
// ──────────────────────────────────────────────────────────────────────────────

describe('ReportingSystemReportsSeeder — orphan cleanup', () => {
  let mockFindService: { main: jest.Mock };
  let mockCreateService: { main: jest.Mock };
  let mockGetService: { main: jest.Mock };
  let mockDeleteService: { main: jest.Mock };

  beforeEach(() => {
    mockFindService = { main: jest.fn() };
    mockCreateService = { main: jest.fn() };
    mockGetService = { main: jest.fn() };
    mockDeleteService = { main: jest.fn() };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ────────────────────────────────────────────────────────────────────────────
  // Scenario 1: Orphan deletion
  // ────────────────────────────────────────────────────────────────────────────
  it('deletes system rows whose definitionKey is not in the registered cubes', async () => {
    const cubeX = makeCube('cube.x');

    // find service returns "already exists" for cubeX (idempotency skip)
    mockFindService.main.mockResolvedValue({ id: 'existing-id-for-cube-x' });

    // get service returns both the registered cube row AND an orphan row
    const orphanRow = makeSystemRow('cube.orphan', 'orphan-id');
    const registeredRow = makeSystemRow('cube.x', 'existing-id-for-cube-x');
    mockGetService.main.mockResolvedValue([registeredRow, orphanRow]);

    // delete service resolves cleanly
    mockDeleteService.main.mockResolvedValue(undefined);

    const seeder = await buildSeeder(
      [cubeX],
      mockFindService,
      mockCreateService,
      mockGetService,
      mockDeleteService,
    );

    await seeder.onApplicationBootstrap();

    // The delete service must have been called scoped to the orphan only
    expect(mockDeleteService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          definitionKey: 'cube.orphan',
          isSystem: true,
        }),
      }),
      undefined,
      undefined,
    );

    // The registered cube row must NOT be deleted
    expect(mockDeleteService.main).not.toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ definitionKey: 'cube.x' }),
      }),
      expect.anything(),
      expect.anything(),
    );
  });

  // ────────────────────────────────────────────────────────────────────────────
  // Scenario 2: No orphans — delete is not called
  // ────────────────────────────────────────────────────────────────────────────
  it('does not call the delete service when there are no orphan rows', async () => {
    const cubeX = makeCube('cube.x');

    // find: already exists → skip seeding
    mockFindService.main.mockResolvedValue({ id: 'existing-id' });

    // get: only the registered row, no orphan
    const registeredRow = makeSystemRow('cube.x', 'existing-id');
    mockGetService.main.mockResolvedValue([registeredRow]);

    const seeder = await buildSeeder(
      [cubeX],
      mockFindService,
      mockCreateService,
      mockGetService,
      mockDeleteService,
    );

    await seeder.onApplicationBootstrap();

    expect(mockDeleteService.main).not.toHaveBeenCalled();
  });

  // ────────────────────────────────────────────────────────────────────────────
  // Scenario 3: No cubes registered — early exit, nothing happens
  // ────────────────────────────────────────────────────────────────────────────
  it('exits early without seeding or deleting when no cubes are registered', async () => {
    const seeder = await buildSeeder(
      null,
      mockFindService,
      mockCreateService,
      mockGetService,
      mockDeleteService,
    );

    await seeder.onApplicationBootstrap();

    expect(mockCreateService.main).not.toHaveBeenCalled();
    expect(mockDeleteService.main).not.toHaveBeenCalled();
    expect(mockGetService.main).not.toHaveBeenCalled();
  });
});
