import { ReportingGetReportCategoriesService } from '@app/reporting/report-category/index.js';
import { ReportingDeleteReportsFavoritesService } from '@app/reporting/report-favorite/index.js';
import {
  ReportingCreateReportService,
  ReportingDeleteReportsService,
  ReportingFindReportService,
  ReportingGetReportsService,
} from '@app/reporting/report/index.js';
import { reportCategories } from '@app/reporting/reporting.seed.js';
import { ReportCube, ReportRegistry } from '@aurora/modules/report-engine/index.js';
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
    // The loader reads the single registry's listAll() (design D13) — not a per-module
    // AURORA_REPORT token — so rows of a cube contributed by ANOTHER bounded context
    // (discovered, never DI-visible to this module) are seeded and never orphaned.
    const registry = { listAll: () => cubes ?? [] };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingSystemReportLoaderService,
        { provide: ReportRegistry, useValue: registry },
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

  describe('Scenario: orphan reconciliation (D12 — every row, system AND user, deleted by id)', () => {
    it('deletes a USER row whose definitionKey no longer matches any registered cube, by id, after its favorites', async () => {
      findReportService.main.mockResolvedValue({ id: 'existing-report-id' });
      const orphanUserRow = {
        id: 'orphan-row-id',
        definitionKey: 'reporting.removed-cube',
        name: 'A user report',
        isSystem: false,
      };
      getReportService.main.mockResolvedValue([orphanUserRow]);
      service = await buildService([registeredCube]);

      await service.load();

      expect(deleteFavoriteService.main).toHaveBeenCalledWith(
        { where: { reportId: { eq: 'orphan-row-id' } } },
        undefined,
        undefined,
      );
      expect(deleteReportService.main).toHaveBeenCalledWith(
        { where: { id: { eq: 'orphan-row-id' } } },
        undefined,
        undefined,
      );
    });

    it('deletes a SYSTEM row whose definitionKey no longer matches any registered cube, by id', async () => {
      findReportService.main.mockResolvedValue({ id: 'existing-report-id' });
      const orphanSystemRow = {
        id: 'orphan-system-row-id',
        definitionKey: 'reporting.removed-cube',
        name: 'Removed report',
        isSystem: true,
      };
      getReportService.main.mockResolvedValue([orphanSystemRow]);
      service = await buildService([registeredCube]);

      await service.load();

      expect(deleteReportService.main).toHaveBeenCalledWith(
        { where: { id: { eq: 'orphan-system-row-id' } } },
        undefined,
        undefined,
      );
    });

    it('logs one [SystemReportLoad] line per deletion naming the definitionKey, id, and system/user', async () => {
      findReportService.main.mockResolvedValue({ id: 'existing-report-id' });
      const orphanUserRow = {
        id: 'orphan-row-id',
        definitionKey: 'reporting.removed-cube',
        name: 'A user report',
        isSystem: false,
      };
      getReportService.main.mockResolvedValue([orphanUserRow]);
      service = await buildService([registeredCube]);

      const logSpy = vi.spyOn((service as any).logger, 'log');

      await service.load();

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringMatching(
          /\[SystemReportLoad\] Deleted orphan report orphan-row-id \(definitionKey "reporting\.removed-cube", user\)\./,
        ),
      );
    });

    it('leaves a USER row of a REGISTERED cube untouched', async () => {
      findReportService.main.mockResolvedValue({ id: 'existing-report-id' });
      const userRowOfRegisteredCube = {
        id: 'user-row-id',
        definitionKey: registeredCube.key,
        name: 'My own report',
        isSystem: false,
      };
      getReportService.main.mockResolvedValue([userRowOfRegisteredCube]);
      service = await buildService([registeredCube]);

      await service.load();

      expect(deleteReportService.main).not.toHaveBeenCalled();
      expect(deleteFavoriteService.main).not.toHaveBeenCalled();
    });

    it('seeds and does NOT orphan a row of a cube contributed by ANOTHER bounded context (design D13, registry union)', async () => {
      // A cube this BC never imports — as `accounts-by-role` is contributed by iam via
      // `forFeature` and reaches this loader ONLY through the single registry's union.
      const crossBcCube: ReportCube = {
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
      findReportService.main.mockResolvedValue({ id: 'existing-report-id' });
      const rowOfCrossBcCube = {
        id: 'cross-bc-row-id',
        definitionKey: crossBcCube.key,
        name: 'Cuentas por rol',
        isSystem: true,
      };
      getReportService.main.mockResolvedValue([rowOfCrossBcCube]);
      // Union of two contributions, as the registry would present after discovery.
      service = await buildService([registeredCube, crossBcCube]);

      await service.load();

      expect(deleteReportService.main).not.toHaveBeenCalled();
      expect(deleteFavoriteService.main).not.toHaveBeenCalled();
    });

    it('deletes a row of a registered cube whose name is no longer expected, when the cube converged this boot (branch b, unchanged)', async () => {
      findReportService.main.mockResolvedValue({ id: 'existing-report-id' });
      const renamedRow = {
        id: 'renamed-row-id',
        definitionKey: registeredCube.key,
        name: 'Old stale name',
        isSystem: true,
      };
      getReportService.main.mockResolvedValue([renamedRow]);
      service = await buildService([registeredCube]);

      await service.load();

      expect(deleteReportService.main).toHaveBeenCalledWith(
        { where: { id: { eq: 'renamed-row-id' } } },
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
        isSystem: true,
      };
      getReportService.main.mockResolvedValue([staleRow]);
      service = await buildService([registeredCube]);

      await service.load();

      expect(deleteReportService.main).not.toHaveBeenCalled();
    });

    it('runs the cleanup and deletes every row when NO cube is registered at all', async () => {
      const rows = [
        { id: 'row-1', definitionKey: 'any.key', name: 'A', isSystem: true },
        { id: 'row-2', definitionKey: 'any.other.key', name: 'B', isSystem: false },
      ];
      getReportService.main.mockResolvedValue(rows);
      service = await buildService([]);

      await service.load();

      expect(deleteReportService.main).toHaveBeenCalledWith(
        { where: { id: { eq: 'row-1' } } },
        undefined,
        undefined,
      );
      expect(deleteReportService.main).toHaveBeenCalledWith(
        { where: { id: { eq: 'row-2' } } },
        undefined,
        undefined,
      );
      expect(createReportService.main).not.toHaveBeenCalled();
    });

    it('logs and does not throw when the cleanup itself fails', async () => {
      findReportService.main.mockResolvedValue({ id: 'existing-report-id' });
      getReportService.main.mockRejectedValue(new Error('DB unavailable'));
      service = await buildService([registeredCube]);

      const errorSpy = vi.spyOn((service as any).logger, 'error');

      await expect(service.load()).resolves.not.toThrow();
      expect(errorSpy).toHaveBeenCalled();
    });
  });

  describe('Scenario: favorites-first delete ordering (load-bearing — pivot FK has no DB cascade)', () => {
    it('deletes favorites BEFORE the report row for every deleted row', async () => {
      findReportService.main.mockResolvedValue({ id: 'existing-report-id' });
      const orphanRow = {
        id: 'orphan-row-id',
        definitionKey: 'reporting.removed-cube',
        name: 'Removed report',
        isSystem: true,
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
