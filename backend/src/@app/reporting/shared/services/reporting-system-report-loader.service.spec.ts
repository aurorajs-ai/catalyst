import { ReportingGetReportCategoriesService } from '@app/reporting/report-category/index.js';
import { ReportingDeleteReportsFavoritesService } from '@app/reporting/report-favorite/index.js';
import {
  ReportingCreateReportService,
  ReportingDeleteReportsService,
  ReportingFindReportService,
  ReportingGetReportsService,
} from '@app/reporting/report/index.js';
import { reportCategories } from '@app/reporting/reporting.seed.js';
import { AURORA_REPORT, ReportCube } from '@aurora/modules/report-engine/index.js';
import { Test } from '@nestjs/testing';

import { ReportingSystemReportLoaderService } from './reporting-system-report-loader.service.js';

describe('ReportingSystemReportLoaderService', () => {
  let service: ReportingSystemReportLoaderService;

  const createReportService = { main: vi.fn() };
  const findReportService = { main: vi.fn() };
  const getReportService = { main: vi.fn() };
  const deleteReportService = { main: vi.fn() };
  const deleteFavoriteService = { main: vi.fn() };
  const getReportCategoriesService = { main: vi.fn() };

  const registeredCube: ReportCube = {
    key: 'reporting.iam.accounts-by-role',
    category: 'IAM',
    resultMode: 'client',
    primaryTableAlias: 'acc',
    primaryTableSql: 'iam_account acc',
    dimensions: [{ key: 'role', expression: 'r.name', tableAlias: 'r' }],
    measures: [
      {
        kind: 'aggregate',
        key: 'total_accounts',
        expression: '*',
        tableAlias: 'acc',
        aggregateFunction: 'COUNT',
      },
    ],
    tenantColumns: { acc: { column: 'acc.d_tenants', isArray: true } },
    systemReports: [
      {
        name: 'Cuentas por rol',
        selection: { dimensions: ['role'], measures: ['total_accounts'] },
      },
    ],
  };

  // DB-returned rows — ids DELIBERATELY DIFFER from `@app/reporting/reporting.seed`'s
  // static `reportCategories` array. This is the load-bearing fixture for the
  // "reads from the DB, not the static array" fix: if the loader ever regresses to
  // building the map from the static array, the categoryId assertions below fail.
  const dbCategoryRows = [
    { id: 'db-returned-iam-category-id', name: 'IAM' },
    { id: 'db-returned-system-category-id', name: 'System' },
  ];

  async function buildService(
    cubes: ReportCube[] | null,
  ): Promise<ReportingSystemReportLoaderService> {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingSystemReportLoaderService,
        { provide: AURORA_REPORT, useValue: cubes },
        { provide: ReportingCreateReportService, useValue: createReportService },
        { provide: ReportingFindReportService, useValue: findReportService },
        { provide: ReportingGetReportsService, useValue: getReportService },
        { provide: ReportingDeleteReportsService, useValue: deleteReportService },
        { provide: ReportingDeleteReportsFavoritesService, useValue: deleteFavoriteService },
        { provide: ReportingGetReportCategoriesService, useValue: getReportCategoriesService },
      ],
    }).compile();

    return moduleRef.get(ReportingSystemReportLoaderService);
  }

  beforeEach(() => {
    vi.clearAllMocks();
    getReportService.main.mockResolvedValue([]);
    getReportCategoriesService.main.mockResolvedValue(dbCategoryRows);
  });

  describe('Scenario: category id resolution reads the DB, not the static array', () => {
    it('resolves categoryId from the DB-returned rows even when they differ from the static reportCategories array', async () => {
      // Sanity guard: the fixture must actually diverge from the static array, or this
      // test would pass for the wrong reason (both sources agreeing).
      const staticIamId = reportCategories.find((category) => category.name === 'IAM')?.id;
      expect(staticIamId).not.toEqual('db-returned-iam-category-id');

      findReportService.main.mockResolvedValue(null);
      service = await buildService([registeredCube]);

      await service.load();

      expect(getReportCategoriesService.main).toHaveBeenCalledWith(undefined, undefined, undefined);
      expect(createReportService.main).toHaveBeenCalledWith(
        expect.objectContaining({ categoryId: 'db-returned-iam-category-id' }),
        undefined,
      );
    });
  });

  describe('Scenario: derive-and-upsert declared systemReports', () => {
    it('creates the report when it does not already exist', async () => {
      findReportService.main.mockResolvedValue(null);
      service = await buildService([registeredCube]);

      await service.load();

      expect(createReportService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          definitionKey: 'reporting.iam.accounts-by-role',
          name: 'Cuentas por rol',
          isSystem: true,
          categoryId: 'db-returned-iam-category-id',
          selection: { dimensions: ['role'], measures: ['total_accounts'] },
        }),
        undefined,
      );
    });

    it('is idempotent — does not create when the instance already exists (find-or-create)', async () => {
      findReportService.main.mockResolvedValue({ id: 'existing-report-id' });
      service = await buildService([registeredCube]);

      await service.load();
      await service.load();

      expect(createReportService.main).not.toHaveBeenCalled();
    });
  });

  describe('Scenario: orphan reconciliation', () => {
    it('deletes a row whose definitionKey no longer matches any registered cube', async () => {
      findReportService.main.mockResolvedValue({ id: 'existing-report-id' });
      const orphanRow = {
        id: 'orphan-row-id',
        definitionKey: 'reporting.removed-cube',
        name: 'Removed report',
      };
      getReportService.main.mockResolvedValue([orphanRow]);
      service = await buildService([registeredCube]);

      await service.load();

      expect(deleteReportService.main).toHaveBeenCalledWith(
        {
          where: {
            definitionKey: { eq: 'reporting.removed-cube' },
            name: { eq: 'Removed report' },
            isSystem: { eq: true },
          },
        },
        undefined,
        undefined,
      );
    });

    it('deletes a row of a registered cube whose name is no longer expected, when the cube converged this boot', async () => {
      findReportService.main.mockResolvedValue({ id: 'existing-report-id' });
      const renamedRow = {
        id: 'renamed-row-id',
        definitionKey: registeredCube.key,
        name: 'Old stale name',
      };
      getReportService.main.mockResolvedValue([renamedRow]);
      service = await buildService([registeredCube]);

      await service.load();

      expect(deleteReportService.main).toHaveBeenCalledWith(
        {
          where: {
            definitionKey: { eq: registeredCube.key },
            name: { eq: 'Old stale name' },
            isSystem: { eq: true },
          },
        },
        undefined,
        undefined,
      );
    });

    it('does NOT delete a row of a registered cube when that cube failed to converge this boot', async () => {
      // The cube's own systemReports seeding fails (find throws) — convergence must be false,
      // so the name-based orphan cleanup must NOT touch this cube's rows.
      findReportService.main.mockRejectedValueOnce(new Error('transient DB error'));
      const staleRow = {
        id: 'stale-row-id',
        definitionKey: registeredCube.key,
        name: 'Old stale name',
      };
      getReportService.main.mockResolvedValue([staleRow]);
      service = await buildService([registeredCube]);

      await service.load();

      expect(deleteReportService.main).not.toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ name: { eq: 'Old stale name' } }),
        }),
        undefined,
        undefined,
      );
    });
  });

  describe('Scenario: favorites-first delete ordering (load-bearing — pivot FK has no DB cascade)', () => {
    it('deletes favorites BEFORE the report row for every deleted row', async () => {
      findReportService.main.mockResolvedValue({ id: 'existing-report-id' });
      const orphanRow = {
        id: 'orphan-row-id',
        definitionKey: 'reporting.removed-cube',
        name: 'Removed report',
      };
      getReportService.main.mockResolvedValue([orphanRow]);
      service = await buildService([registeredCube]);

      await service.load();

      expect(deleteFavoriteService.main).toHaveBeenCalledTimes(1);
      expect(deleteReportService.main).toHaveBeenCalledTimes(1);

      const favoriteCallOrder = deleteFavoriteService.main.mock.invocationCallOrder[0];
      const reportCallOrder = deleteReportService.main.mock.invocationCallOrder[0];
      expect(favoriteCallOrder).toBeLessThan(reportCallOrder);
    });
  });
});
