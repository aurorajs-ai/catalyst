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
import { AURORA_REPORT } from '@aurora/modules/report-engine';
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
  // The seeder now requires category services — provide no-op stubs so orphan
  // cleanup tests continue to work without exercising category seeding logic.
  const noopFindCategory = { main: jest.fn().mockResolvedValue(null) };
  const noopCreateCategory = { main: jest.fn().mockResolvedValue(undefined) };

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
      {
        provide: 'REPORTING_FIND_REPORT_CATEGORY_SERVICE',
        useValue: noopFindCategory,
      },
      {
        provide: 'REPORTING_CREATE_REPORT_CATEGORY_SERVICE',
        useValue: noopCreateCategory,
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

// ──────────────────────────────────────────────────────────────────────────────
// Task 4.1 — TDD (RED before implementation):
//
// The seeder must:
//   (a) Seed report-category rows (name+color) idempotently before seeding reports.
//   (b) Resolve each cube's category NAME to the seeded category UUID and set
//       categoryId (FK) on the report row — NOT the string name.
//   (c) Be idempotent: running twice neither duplicates categories nor reports.
// ──────────────────────────────────────────────────────────────────────────────

async function buildSeederWithCategories(
  cubes: ReturnType<typeof makeCube & { category?: string }>[] | null,
  services: {
    mockFindReportService: { main: jest.Mock };
    mockCreateReportService: { main: jest.Mock };
    mockGetReportService: { main: jest.Mock };
    mockDeleteReportService: { main: jest.Mock };
    mockFindCategoryService: { main: jest.Mock };
    mockCreateCategoryService: { main: jest.Mock };
  },
): Promise<ReportingSystemReportsSeeder> {
  const moduleRef = await Test.createTestingModule({
    providers: [
      ReportingSystemReportsSeeder,
      { provide: AURORA_REPORT, useValue: cubes },
      {
        provide: 'REPORTING_CREATE_REPORT_SERVICE',
        useValue: services.mockCreateReportService,
      },
      {
        provide: 'REPORTING_FIND_REPORT_SERVICE',
        useValue: services.mockFindReportService,
      },
      {
        provide: 'REPORTING_GET_REPORTS_SERVICE',
        useValue: services.mockGetReportService,
      },
      {
        provide: 'REPORTING_DELETE_REPORTS_SERVICE',
        useValue: services.mockDeleteReportService,
      },
      {
        provide: 'REPORTING_FIND_REPORT_CATEGORY_SERVICE',
        useValue: services.mockFindCategoryService,
      },
      {
        provide: 'REPORTING_CREATE_REPORT_CATEGORY_SERVICE',
        useValue: services.mockCreateCategoryService,
      },
    ],
  }).compile();

  jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
  jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

  return moduleRef.get(ReportingSystemReportsSeeder);
}

const makeCubeWithCategory = (key: string, category?: string) => ({
  ...makeCube(key),
  category,
  displayName: `${key} Report`,
  description: `Auto-seeded report for ${key}`,
});

describe('ReportingSystemReportsSeeder — category seeding (Task 4.1)', () => {
  let services: {
    mockFindReportService: { main: jest.Mock };
    mockCreateReportService: { main: jest.Mock };
    mockGetReportService: { main: jest.Mock };
    mockDeleteReportService: { main: jest.Mock };
    mockFindCategoryService: { main: jest.Mock };
    mockCreateCategoryService: { main: jest.Mock };
  };

  beforeEach(() => {
    services = {
      mockFindReportService: { main: jest.fn() },
      mockCreateReportService: { main: jest.fn() },
      mockGetReportService: { main: jest.fn() },
      mockDeleteReportService: { main: jest.fn() },
      mockFindCategoryService: { main: jest.fn() },
      mockCreateCategoryService: { main: jest.fn() },
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // ────────────────────────────────────────────────────────────────────────────
  // Scenario 4: Category rows are seeded before reports
  // After bootstrapping with an IAM cube (category: 'IAM'), the seeder must have
  // attempted to find-or-create an 'IAM' category row via the category services.
  // ────────────────────────────────────────────────────────────────────────────
  it('seeds report-category rows for each distinct category in the cubes', async () => {
    const iamCube = makeCubeWithCategory('iam.accounts-by-role', 'IAM');
    const iamCategoryId = 'cat-uuid-iam';

    // Category not found → must be created
    services.mockFindCategoryService.main.mockResolvedValue(null);
    services.mockCreateCategoryService.main.mockResolvedValue(undefined);

    // Report already exists — skip report seeding, focus on category side
    services.mockFindReportService.main.mockResolvedValue({ id: 'existing-report-id' });
    services.mockGetReportService.main.mockResolvedValue([
      makeSystemRow('iam.accounts-by-role', 'existing-report-id'),
    ]);
    services.mockDeleteReportService.main.mockResolvedValue(undefined);

    const seeder = await buildSeederWithCategories([iamCube], services);
    await seeder.onApplicationBootstrap();

    // The seeder must attempt to find the 'IAM' category by name
    expect(services.mockFindCategoryService.main).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ name: 'IAM' }) }),
      undefined,
      undefined,
    );

    // Since it was not found, the seeder must have created it
    expect(services.mockCreateCategoryService.main).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'IAM', color: '#6366f1' }),
      undefined,
    );
  });

  // ────────────────────────────────────────────────────────────────────────────
  // Scenario 5: Seeded IAM report gets categoryId (UUID), not the string "IAM"
  // The cube's category NAME must be resolved to the seeded category's UUID.
  // ────────────────────────────────────────────────────────────────────────────
  it('resolves the cube category name to the seeded categoryId UUID on the report row', async () => {
    const iamCube = makeCubeWithCategory('iam.accounts-by-role', 'IAM');
    const iamCategoryId = 'cat-uuid-iam-resolved';

    // Category exists — find returns the seeded row
    services.mockFindCategoryService.main.mockResolvedValue({
      id: iamCategoryId,
      name: 'IAM',
      color: '#6366f1',
    });

    // Report not yet seeded → will be created
    services.mockFindReportService.main.mockResolvedValue(null);
    services.mockCreateReportService.main.mockResolvedValue(undefined);
    services.mockGetReportService.main.mockResolvedValue([]);
    services.mockDeleteReportService.main.mockResolvedValue(undefined);

    const seeder = await buildSeederWithCategories([iamCube], services);
    await seeder.onApplicationBootstrap();

    // The report must be created with categoryId = UUID (not the string "IAM")
    expect(services.mockCreateReportService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        categoryId: iamCategoryId,
      }),
      undefined,
    );

    // Specifically, the old string "IAM" must NOT appear as categoryId
    expect(services.mockCreateReportService.main).not.toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: 'IAM' }),
      undefined,
    );
  });

  // ────────────────────────────────────────────────────────────────────────────
  // Scenario 6: Reseed is idempotent — no duplicate categories or reports
  // Running bootstrap twice: the second run finds existing categories and reports
  // and must NOT call create on either.
  // ────────────────────────────────────────────────────────────────────────────
  it('does not create duplicate categories or reports when seeded twice', async () => {
    const iamCube = makeCubeWithCategory('iam.accounts-by-role', 'IAM');
    const iamCategoryId = 'cat-uuid-iam';

    // Both category and report already exist
    services.mockFindCategoryService.main.mockResolvedValue({
      id: iamCategoryId,
      name: 'IAM',
      color: '#6366f1',
    });
    services.mockFindReportService.main.mockResolvedValue({ id: 'existing-report-id' });
    services.mockGetReportService.main.mockResolvedValue([
      makeSystemRow('iam.accounts-by-role', 'existing-report-id'),
    ]);
    services.mockDeleteReportService.main.mockResolvedValue(undefined);

    const seeder = await buildSeederWithCategories([iamCube], services);

    // Run twice
    await seeder.onApplicationBootstrap();
    await seeder.onApplicationBootstrap();

    // No new category or report must have been created on either run
    expect(services.mockCreateCategoryService.main).not.toHaveBeenCalled();
    expect(services.mockCreateReportService.main).not.toHaveBeenCalled();
  });

  // ────────────────────────────────────────────────────────────────────────────
  // Scenario 7: System category fallback — cube with unknown category name gets
  // the System category id (never leaves categoryId null).
  // ────────────────────────────────────────────────────────────────────────────
  it('falls back to the System category when the cube has no matching category', async () => {
    const unknownCube = makeCubeWithCategory('custom.cube', 'UnknownCategory');
    const systemCategoryId = 'cat-uuid-system';

    // 'UnknownCategory' not found → return null
    // 'System' found → return the System row
    services.mockFindCategoryService.main.mockImplementation(async (qs: any) => {
      if (qs?.where?.name === 'System')
        return { id: systemCategoryId, name: 'System', color: '#71717a' };
      return null;
    });
    // Create is called for 'UnknownCategory' only if the seed tries to create it;
    // for this scenario the cube provides an explicit category that has no matching row —
    // the seeder should fall back to System instead of leaving categoryId null.
    services.mockCreateCategoryService.main.mockResolvedValue(undefined);

    services.mockFindReportService.main.mockResolvedValue(null);
    services.mockCreateReportService.main.mockResolvedValue(undefined);
    services.mockGetReportService.main.mockResolvedValue([]);
    services.mockDeleteReportService.main.mockResolvedValue(undefined);

    const seeder = await buildSeederWithCategories([unknownCube], services);
    await seeder.onApplicationBootstrap();

    // The report must be created with the System category id (not null, not 'UnknownCategory')
    expect(services.mockCreateReportService.main).toHaveBeenCalledWith(
      expect.objectContaining({ categoryId: systemCategoryId }),
      undefined,
    );
  });

  // ────────────────────────────────────────────────────────────────────────────
  // Scenario 8: Neither cube category nor System category resolves →
  // report seeding is SKIPPED (no FK violation from a fabricated UUID).
  //
  // This replaces the old randomUUID() last-resort fallback that fabricated a
  // categoryId pointing to a non-existent row — a guaranteed FK violation.
  // ────────────────────────────────────────────────────────────────────────────
  it('skips report seeding when neither the cube category nor System category can be resolved', async () => {
    const unknownCube = makeCubeWithCategory('custom.cube', 'UnknownCategory');

    // All category find calls return null — neither 'UnknownCategory' nor any
    // palette category (including 'System') can be found or created.
    services.mockFindCategoryService.main.mockResolvedValue(null);
    // Create succeeds but the returned new category id is tracked via the return value
    // from findOrCreateCategory. Since find returns null and create resolves void,
    // the seeder builds the categoryIdByName map with generated UUIDs for the palette.
    // However, 'UnknownCategory' is NOT in the palette, so it won't be in the map.
    // The System category IS in the palette and will be in the map via find-or-create.
    //
    // To simulate "both unresolvable": make create throw so find-or-create returns null
    // for EVERY palette entry (including System).
    services.mockCreateCategoryService.main.mockRejectedValue(new Error('DB unavailable'));

    services.mockFindReportService.main.mockResolvedValue(null);
    services.mockCreateReportService.main.mockResolvedValue(undefined);
    services.mockGetReportService.main.mockResolvedValue([]);
    services.mockDeleteReportService.main.mockResolvedValue(undefined);

    const seeder = await buildSeederWithCategories([unknownCube], services);
    await seeder.onApplicationBootstrap();

    // The create report service must NOT be called — seeding is skipped rather
    // than fabricating a UUID that would cause a FK violation.
    expect(services.mockCreateReportService.main).not.toHaveBeenCalled();
  });
});
