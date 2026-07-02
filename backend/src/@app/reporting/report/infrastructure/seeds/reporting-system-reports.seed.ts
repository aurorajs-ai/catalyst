/**
 * Idempotent seed for system reports.
 *
 * Order of operations:
 *   1. Seed all known report-category rows (find-or-create by name).
 *   2. Build a name→id map from the seeded categories.
 *   3. For each registered cube, find-or-create a system report row,
 *      resolving the cube's category name to the corresponding categoryId UUID.
 *      Falls back to the System category if the cube's name has no matching row.
 *   4. Delete orphan system report rows whose definitionKey is no longer registered.
 *
 * HR-PORTS-001 COMPLY: no imports from other @app BCs.
 */
import { randomUUID } from 'crypto';

import type {
  ReportingCreateReportService,
  ReportingDeleteReportsService,
  ReportingFindReportService,
  ReportingGetReportsService,
} from '@app/reporting/report';
import type {
  ReportingCreateReportCategoryService,
  ReportingFindReportCategoryService,
} from '@app/reporting/report-category';
import type { ReportCube } from '@aurora/modules/report-engine';
import { AURORA_REPORT } from '@aurora/modules/report-engine';
import { Inject, Injectable, Logger, OnApplicationBootstrap, Optional } from '@nestjs/common';

// ──────────────────────────────────────────────────────────────────────────────
// Category palette — seeded idempotently on every bootstrap.
// Colors are the design-handoff values (§7 of refine-reporting-catalog-and-categories).
// IAM uses indigo (#6366f1) to distinguish the one real report from generic System;
// confirmed as a sensible default pending final design sign-off.
// ──────────────────────────────────────────────────────────────────────────────
interface CategorySeed {
  name: string;
  color: string;
}

const CATEGORY_PALETTE: CategorySeed[] = [
  { name: 'Ventas', color: '#f97316' },
  { name: 'Finanzas', color: '#16a34a' },
  { name: 'RRHH', color: '#8b5cf6' },
  { name: 'Operaciones', color: '#3b82f6' },
  { name: 'Marketing', color: '#ec4899' },
  { name: 'System', color: '#71717a' },
  { name: 'IAM', color: '#6366f1' },
];

const SYSTEM_CATEGORY_NAME = 'System';

@Injectable()
export class ReportingSystemReportsSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(ReportingSystemReportsSeeder.name);

  constructor(
    @Optional()
    @Inject(AURORA_REPORT)
    private readonly cubes: ReportCube[] | null,
    @Inject('REPORTING_CREATE_REPORT_SERVICE')
    private readonly createReportService: Pick<ReportingCreateReportService, 'main'>,
    @Inject('REPORTING_FIND_REPORT_SERVICE')
    private readonly findReportService: Pick<ReportingFindReportService, 'main'>,
    @Inject('REPORTING_GET_REPORTS_SERVICE')
    private readonly getReportService: Pick<ReportingGetReportsService, 'main'>,
    @Inject('REPORTING_DELETE_REPORTS_SERVICE')
    private readonly deleteReportService: Pick<ReportingDeleteReportsService, 'main'>,
    @Inject('REPORTING_FIND_REPORT_CATEGORY_SERVICE')
    private readonly findCategoryService: Pick<ReportingFindReportCategoryService, 'main'>,
    @Inject('REPORTING_CREATE_REPORT_CATEGORY_SERVICE')
    private readonly createCategoryService: Pick<ReportingCreateReportCategoryService, 'main'>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (!this.cubes || this.cubes.length === 0) {
      this.logger.warn(
        '[ReportingSystemReportsSeeder] No cubes registered — skipping system report seed.',
      );
      return;
    }

    // Step 1: seed all category rows and build name→id map
    const categoryIdByName = await this.seedCategories();

    // Step 2: seed one system report per registered cube
    for (const cube of this.cubes) {
      await this.seedSystemReport(cube, categoryIdByName);
    }

    // Step 3: delete orphan system report rows
    await this.deleteOrphanSystemReports();
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Step 1 — seed report-category rows (find-or-create by name)
  // Returns a map of name → id for all successfully seeded/found categories.
  // ────────────────────────────────────────────────────────────────────────────
  private async seedCategories(): Promise<Map<string, string>> {
    const categoryIdByName = new Map<string, string>();

    for (const categoryDef of CATEGORY_PALETTE) {
      const categoryId = await this.findOrCreateCategory(categoryDef);
      if (categoryId) {
        categoryIdByName.set(categoryDef.name, categoryId);
      }
    }

    return categoryIdByName;
  }

  private async findOrCreateCategory(categoryDef: CategorySeed): Promise<string | null> {
    // First check: category already exists.
    try {
      const existing = await this.findCategoryService.main(
        { where: { name: categoryDef.name } } as any,
        undefined,
        undefined,
      );

      if (existing?.id) {
        this.logger.debug(
          `[CategorySeed] Category "${categoryDef.name}" already exists — skipping.`,
        );
        return existing.id as string;
      }
    } catch (findErr) {
      this.logger.error(
        `[CategorySeed] Failed to find category "${categoryDef.name}": ${(findErr as Error).message}`,
      );
      return null;
    }

    // Category does not exist — create it.
    const newId = randomUUID();
    try {
      await this.createCategoryService.main(
        {
          id: newId,
          name: categoryDef.name,
          color: categoryDef.color,
        } as any,
        undefined,
      );

      this.logger.log(`[CategorySeed] Seeded category "${categoryDef.name}".`);
      return newId;
    } catch (createErr) {
      // Concurrent-create race: another instance already inserted the row.
      // Re-find by name and return the winner's id.
      this.logger.warn(
        `[CategorySeed] Concurrent create for "${categoryDef.name}" — attempting re-find.`,
      );
      try {
        const winner = await this.findCategoryService.main(
          { where: { name: categoryDef.name } } as any,
          undefined,
          undefined,
        );
        if (winner?.id) {
          return winner.id as string;
        }
      } catch (reFindErr) {
        this.logger.error(
          `[CategorySeed] Re-find after concurrent create failed for "${categoryDef.name}": ${(reFindErr as Error).message}`,
        );
      }

      this.logger.error(
        `[CategorySeed] Could not resolve category "${categoryDef.name}" after create failure: ${(createErr as Error).message}`,
      );
      return null;
    }
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Step 2 — seed a system report for one cube
  // Resolves the cube's category name to a categoryId UUID.
  // Falls back to the System category id if no match.
  // Skips seeding entirely if neither the cube's category NOR the System category
  // resolves to a real seeded id — categoryId is a NOT NULL FK and must reference
  // a real row; fabricating a UUID would cause a FK violation.
  // ────────────────────────────────────────────────────────────────────────────
  private async seedSystemReport(
    cube: ReportCube,
    categoryIdByName: Map<string, string>,
  ): Promise<void> {
    try {
      // Idempotency check — skip if already seeded
      const existing = await this.findReportService.main(
        { where: { definitionKey: cube.key, isSystem: true } } as any,
        undefined,
        undefined,
      );

      if (existing?.id) {
        this.logger.debug(
          `[SystemReportSeed] Report for cube "${cube.key}" already exists — skipping.`,
        );
        return;
      }

      // Resolve cube's category name → UUID; fall back to System if not found.
      // Do NOT fall back to a fabricated UUID — categoryId is a NOT NULL FK constraint.
      const cubeCategory: string = (cube as any).category ?? SYSTEM_CATEGORY_NAME;
      const categoryId: string | undefined =
        categoryIdByName.get(cubeCategory) ?? categoryIdByName.get(SYSTEM_CATEGORY_NAME);

      if (categoryId === undefined) {
        this.logger.warn(
          `[SystemReportSeed] No resolved categoryId for cube "${cube.key}" (tried "${cubeCategory}" and "${SYSTEM_CATEGORY_NAME}") — skipping to avoid FK violation.`,
        );
        return;
      }

      // Build a minimal default selection from the cube whitelist
      const defaultDimension = cube.dimensions[0]?.key;
      const defaultMeasure = cube.measures[0]?.key;
      const selection = {
        dimensions: defaultDimension ? [defaultDimension] : [],
        measures: defaultMeasure ? [defaultMeasure] : [],
      };

      await this.createReportService.main(
        {
          id: randomUUID(),
          definitionKey: cube.key,
          name: (cube as any).displayName ?? `${cube.key} (system)`,
          description:
            (cube as any).description ?? `Auto-seeded system report for cube ${cube.key}.`,
          categoryId,
          owner: 'aurora',
          updateFrequency: 'on-demand',
          selection,
          isSystem: true,
          accountId: null,
          visibility: 'public',
          tenantId: null,
        } as any,
        undefined,
      );

      this.logger.log(`[SystemReportSeed] Seeded system report for cube "${cube.key}".`);
    } catch (err) {
      this.logger.error(
        `[SystemReportSeed] Failed to seed system report for cube "${cube.key}": ${(err as Error).message}`,
      );
    }
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Step 3 — remove orphan system report rows
  // Deletes system report rows whose definitionKey is no longer registered.
  // ────────────────────────────────────────────────────────────────────────────
  private async deleteOrphanSystemReports(): Promise<void> {
    try {
      const registeredKeys = new Set((this.cubes ?? []).map((c) => c.key));

      const allSystemRows: any[] = await this.getReportService.main(
        { where: { isSystem: true } } as any,
        undefined,
        undefined,
      );

      const orphanKeys = allSystemRows
        .filter((row: any) => !registeredKeys.has(row.definitionKey))
        .map((row: any) => row.definitionKey);

      if (orphanKeys.length === 0) {
        return;
      }

      for (const orphanKey of orphanKeys) {
        await this.deleteReportService.main(
          { where: { definitionKey: orphanKey, isSystem: true } } as any,
          undefined,
          undefined,
        );
      }

      this.logger.log(
        `[SystemReportSeed] Deleted ${orphanKeys.length} orphan system report(s): ${orphanKeys.join(', ')}.`,
      );
    } catch (err) {
      this.logger.error(
        `[SystemReportSeed] Failed to delete orphan system reports: ${(err as Error).message}`,
      );
    }
  }
}
