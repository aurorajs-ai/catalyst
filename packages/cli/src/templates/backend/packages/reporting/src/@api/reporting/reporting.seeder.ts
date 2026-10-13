import { ReportingSeedReportCategoriesService } from '@app/reporting/report-category/application/create/reporting-seed-report-categories.service.js';
import { reportCategories } from '@app/reporting/reporting.seed.js';
import { ReportingSystemReportLoaderService } from '@app/reporting/shared/services/reporting-system-report-loader.service.js';
import { Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class ReportingSeeder implements OnApplicationBootstrap {
  constructor(
    /* #region customizations */
    private readonly seedReportCategoriesService: ReportingSeedReportCategoriesService,
    private readonly systemReportLoader: ReportingSystemReportLoaderService,
    /* #endregion customizations */
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    /* #region customizations */
    // Report categories are operator-editable CRUD rows (NOT code-owned `isSystem`
    // rows) — seed INSERT-ONLY so an operator's color edit is never overwritten on
    // reboot. The insert-only policy is OWNED by the service itself (never pass
    // `updateOnDuplicate` — see design.md D2).
    await this.seedReportCategoriesService.seedAll(reportCategories);

    // The loader resolves the category name→id map itself by reading the DB (NOT
    // from the static `reportCategories` array — on an already-seeded DB the rows
    // may exist under different ids than the array's fixed uuidv5 values).
    await this.systemReportLoader.load();
    /* #endregion customizations */
  }
}
