/**
 * Idempotent seed for system reports.
 *
 * Registers one system report row for each registered cube.
 * Uses find-or-create by definitionKey — idempotent on re-deploy.
 * Spec: "Seed is idempotent on re-deploy".
 *
 * After seeding, deletes any system report rows (isSystem: true) whose
 * definitionKey is no longer among the registered cubes. This removes
 * leftover rows from cubes that were removed or renamed between deploys.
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
import type { ReportCube } from '@aurora/modules';
import { AURORA_REPORT } from '@aurora/modules';
import { Inject, Injectable, Logger, OnApplicationBootstrap, Optional } from '@nestjs/common';

@Injectable()
export class ReportingSystemReportsSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(ReportingSystemReportsSeeder.name);

  constructor(
    @Optional()
    @Inject(AURORA_REPORT)
    private readonly cubes: ReportCube[] | null,
    @Inject('REPORTING_CREATE_REPORT_SERVICE')
    private readonly createService: Pick<ReportingCreateReportService, 'main'>,
    @Inject('REPORTING_FIND_REPORT_SERVICE')
    private readonly findService: Pick<ReportingFindReportService, 'main'>,
    @Inject('REPORTING_GET_REPORTS_SERVICE')
    private readonly getService: Pick<ReportingGetReportsService, 'main'>,
    @Inject('REPORTING_DELETE_REPORTS_SERVICE')
    private readonly deleteService: Pick<ReportingDeleteReportsService, 'main'>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (!this.cubes || this.cubes.length === 0) {
      this.logger.warn(
        '[ReportingSystemReportsSeeder] No cubes registered — skipping system report seed.',
      );
      return;
    }

    for (const cube of this.cubes) {
      await this.seedSystemReport(cube);
    }

    await this.deleteOrphanSystemReports();
  }

  private async seedSystemReport(cube: ReportCube): Promise<void> {
    try {
      // Idempotency check — skip if already seeded.
      // NOTE: rows already seeded will keep their original values (skip-if-exists logic).
      // To refresh metadata for an existing report, delete its row and let the seeder re-create it.
      const existing = await this.findService.main(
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

      // Build a minimal default selection from the cube whitelist
      const defaultDimension = cube.dimensions[0]?.key;
      const defaultMeasure = cube.measures[0]?.key;
      const selection = {
        dimensions: defaultDimension ? [defaultDimension] : [],
        measures: defaultMeasure ? [defaultMeasure] : [],
      };

      await this.createService.main(
        {
          id: randomUUID(),
          definitionKey: cube.key,
          // Use cube-declared display metadata when available.
          name: cube.displayName ?? `${cube.key} (system)`,
          description: cube.description ?? `Auto-seeded system report for cube ${cube.key}.`,
          category: cube.category ?? 'System',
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

  /**
   * Removes system report rows whose definitionKey is no longer among the registered cubes.
   * This cleans up rows left behind when a cube is removed or renamed between deploys.
   */
  private async deleteOrphanSystemReports(): Promise<void> {
    try {
      const registeredKeys = new Set((this.cubes ?? []).map((c) => c.key));

      const allSystemRows: any[] = await this.getService.main(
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
        await this.deleteService.main(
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
