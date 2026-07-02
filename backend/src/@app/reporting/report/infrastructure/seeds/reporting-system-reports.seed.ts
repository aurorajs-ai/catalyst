/**
 * Idempotent seed for system reports.
 *
 * OWNERSHIP SEMANTICS: `isSystem` rows are OWNED BY THE CODE. On every boot this
 * seed converges the database to the declared state (cube `systemReports`, or
 * the minimal auto-generated instance). A manual edit to a system row's `name`
 * will be reverted on the next boot: the renamed row is deleted and the
 * canonical one recreated. Curate system reports in code, never in the DB.
 *
 * Order of operations:
 *   1. Seed all known report-category rows (find-or-create by name).
 *   2. Build a name→id map from the seeded categories.
 *   3. For each registered cube, seed its curated system report instance(s):
 *      - If the cube declares `systemReports` (non-empty), find-or-create each
 *        declared instance by `{ definitionKey, name, isSystem: true }`.
 *      - Otherwise, find-or-create the minimal auto-generated instance (current
 *        behavior) — same key, plus `name` for consistency with the above.
 *      Category resolution (cube's category name → categoryId UUID, falling back
 *      to the System category) is unchanged.
 *   4. Delete orphan system report rows (favorites of each deleted row are
 *      deleted first — the pivot FK has no DB-level cascade):
 *      - rows whose definitionKey is no longer registered by any cube
 *        (unconditional), AND
 *      - rows of a REGISTERED cube whose `name` is not among that cube's
 *        expected names — gated on the cube having fully seeded/verified its
 *        expected set THIS boot, so a transient seeding failure never leaves a
 *        cube with zero reports.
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
import type { ReportingDeleteReportsFavoritesService } from '@app/reporting/report-favorite';
import type { ReportCube, ReportSelection } from '@aurora/modules/report-engine';
import { AURORA_REPORT } from '@aurora/modules/report-engine';
import { Inject, Injectable, Logger, OnApplicationBootstrap, Optional } from '@nestjs/common';

/** One resolved system-report instance ready to be find-or-created. */
interface ResolvedSystemReportInstance {
  name: string;
  description: string;
  selection: ReportSelection;
}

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
    @Inject('REPORTING_DELETE_REPORT_FAVORITE_SERVICE')
    private readonly deleteFavoriteService: Pick<ReportingDeleteReportsFavoritesService, 'main'>,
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

    // Step 2: seed the system report instance(s) for each registered cube,
    // tracking which cubes fully converged (all expected instances seeded/verified)
    const convergedCubeKeys = new Set<string>();
    for (const cube of this.cubes) {
      const converged = await this.seedCubeSystemReports(cube, categoryIdByName);
      if (converged) {
        convergedCubeKeys.add(cube.key);
      }
    }

    // Step 3: delete orphan system report rows
    await this.deleteOrphanSystemReports(convergedCubeKeys);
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
  // Step 2 — seed the system report instance(s) for one cube
  // When the cube declares `systemReports` (non-empty), seed exactly those
  // curated instances and skip the minimal auto-generated one. Otherwise, fall
  // back to the minimal auto-generated instance built from the cube's first
  // dimension/measure (current behavior).
  // Returns true only when EVERY expected instance was seeded or verified —
  // the convergence signal that gates name-based orphan cleanup.
  // ────────────────────────────────────────────────────────────────────────────
  private async seedCubeSystemReports(
    cube: ReportCube,
    categoryIdByName: Map<string, string>,
  ): Promise<boolean> {
    if (cube.systemReports && cube.systemReports.length > 0) {
      let allSeeded = true;
      for (const systemReport of cube.systemReports) {
        const seeded = await this.seedSystemReport(cube, categoryIdByName, {
          name: systemReport.name,
          description: systemReport.description ?? this.defaultDescription(cube),
          selection: systemReport.selection,
        });
        allSeeded = seeded && allSeeded;
      }
      return allSeeded;
    }

    return this.seedSystemReport(cube, categoryIdByName, {
      name: this.minimalInstanceName(cube),
      description: this.defaultDescription(cube),
      selection: this.buildMinimalSelection(cube),
    });
  }

  /** The seeded name of the minimal auto-generated instance for a cube. */
  private minimalInstanceName(cube: ReportCube): string {
    return cube.displayName ?? `${cube.key} (system)`;
  }

  private defaultDescription(cube: ReportCube): string {
    return cube.description ?? `Auto-seeded system report for cube ${cube.key}.`;
  }

  /** Minimal default selection built from the cube's first dimension/measure. */
  private buildMinimalSelection(cube: ReportCube): ReportSelection {
    const defaultDimension = cube.dimensions[0]?.key;
    const defaultMeasure = cube.measures[0]?.key;
    return {
      dimensions: defaultDimension ? [defaultDimension] : [],
      measures: defaultMeasure ? [defaultMeasure] : [],
    };
  }

  /**
   * Find-or-create a single system report instance.
   * Resolves the cube's category name to a categoryId UUID, falling back to the
   * System category id if no match. Skips seeding entirely if neither the cube's
   * category NOR the System category resolves to a real seeded id — categoryId
   * is a NOT NULL FK and must reference a real row; fabricating a UUID would
   * cause a FK violation.
   * Returns true when the instance exists after the call (found or created);
   * false on skip or failure — callers use it as the convergence signal.
   */
  private async seedSystemReport(
    cube: ReportCube,
    categoryIdByName: Map<string, string>,
    instance: ResolvedSystemReportInstance,
  ): Promise<boolean> {
    try {
      // Idempotency check — find-or-create by definitionKey + name + isSystem, so a
      // cube can declare several curated instances without colliding on the key alone.
      const existing = await this.findReportService.main(
        { where: { definitionKey: cube.key, name: instance.name, isSystem: true } } as any,
        undefined,
        undefined,
      );

      if (existing?.id) {
        this.logger.debug(
          `[SystemReportSeed] Report "${instance.name}" for cube "${cube.key}" already exists — skipping.`,
        );
        return true;
      }

      // Resolve cube's category name → UUID; fall back to System if not found.
      // Do NOT fall back to a fabricated UUID — categoryId is a NOT NULL FK constraint.
      const cubeCategory: string = cube.category ?? SYSTEM_CATEGORY_NAME;
      const categoryId: string | undefined =
        categoryIdByName.get(cubeCategory) ?? categoryIdByName.get(SYSTEM_CATEGORY_NAME);

      if (categoryId === undefined) {
        this.logger.warn(
          `[SystemReportSeed] No resolved categoryId for cube "${cube.key}" (tried "${cubeCategory}" and "${SYSTEM_CATEGORY_NAME}") — skipping to avoid FK violation.`,
        );
        return false;
      }

      await this.createReportService.main(
        {
          id: randomUUID(),
          definitionKey: cube.key,
          name: instance.name,
          description: instance.description,
          categoryId,
          owner: 'aurora',
          updateFrequency: 'on-demand',
          selection: instance.selection,
          isSystem: true,
          accountId: null,
          // Seeded rows are always public: they are isSystem:true with accountId:null,
          // and the catalog ignores `visibility` for system rows.
          visibility: 'public',
          tenantId: null,
        } as any,
        undefined,
      );

      this.logger.log(
        `[SystemReportSeed] Seeded system report "${instance.name}" for cube "${cube.key}".`,
      );
      return true;
    } catch (err) {
      this.logger.error(
        `[SystemReportSeed] Failed to seed system report "${instance.name}" for cube "${cube.key}": ${(err as Error).message}`,
      );
      return false;
    }
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Step 3 — remove orphan system report rows
  // Deletes:
  //   (a) rows whose definitionKey is no longer registered by any cube
  //       (unconditional — real orphans), and
  //   (b) rows of a REGISTERED cube whose `name` is not among that cube's
  //       expected names (declared systemReports, or the minimal name) — ONLY
  //       when the cube fully converged this boot, so a transient seeding
  //       failure never leaves a registered cube with zero reports.
  // Favorites of each deleted row are deleted first: the pivot FK is declared
  // with constraints:false, so the DB does not cascade.
  // NOTE: declaring `systemReports` on a cube that already seeded its minimal
  // instance REPLACES it — the seed converges the DB to the declared state
  // (see the ownership note in the file header).
  // ────────────────────────────────────────────────────────────────────────────
  private async deleteOrphanSystemReports(convergedCubeKeys: Set<string>): Promise<void> {
    try {
      const expectedNamesByKey = new Map<string, Set<string>>(
        (this.cubes ?? []).map((cube) => [cube.key, this.expectedSystemReportNames(cube)]),
      );

      const allSystemRows: any[] = await this.getReportService.main(
        { where: { isSystem: true } } as any,
        undefined,
        undefined,
      );

      const rowsToDelete = allSystemRows.filter((row: any) => {
        const expectedNames = expectedNamesByKey.get(row.definitionKey);
        if (!expectedNames) {
          return true;
        }
        return convergedCubeKeys.has(row.definitionKey) && !expectedNames.has(row.name);
      });

      if (rowsToDelete.length === 0) {
        return;
      }

      for (const row of rowsToDelete) {
        await this.deleteFavoriteService.main(
          { where: { reportId: row.id } },
          undefined,
          undefined,
        );
        await this.deleteReportService.main(
          { where: { definitionKey: row.definitionKey, name: row.name, isSystem: true } } as any,
          undefined,
          undefined,
        );
      }

      this.logger.log(
        `[SystemReportSeed] Deleted ${rowsToDelete.length} orphan system report(s): ` +
          `${rowsToDelete.map((row: any) => `${row.definitionKey}/${row.name}`).join(', ')}.`,
      );
    } catch (err) {
      this.logger.error(
        `[SystemReportSeed] Failed to delete orphan system reports: ${(err as Error).message}`,
      );
    }
  }

  /** The set of report names expected to exist for a registered cube. */
  private expectedSystemReportNames(cube: ReportCube): Set<string> {
    if (cube.systemReports && cube.systemReports.length > 0) {
      return new Set(cube.systemReports.map((systemReport) => systemReport.name));
    }
    return new Set([this.minimalInstanceName(cube)]);
  }
}
