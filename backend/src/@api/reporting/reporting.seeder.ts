/**
 * @aurora-catalyst-generated
 * @source cliter/reporting
 */
import { ReportingSeedReportCategoriesService } from '@app/reporting/report-category/application/create/reporting-seed-report-categories.service.js';
import { boundedContexts, permissions, reportCategories } from '@app/reporting/reporting.seed.js';
import { ReportingSystemReportLoaderService } from '@app/reporting/shared/services/reporting-system-report-loader.service.js';
import {
  IAM_BOUNDED_CONTEXT_SEEDER,
  type IIamBoundedContextSeeder,
} from '@bridges/iam/bounded-context/ports/index.js';
import {
  IAM_PERMISSION_SEEDER,
  type IIamPermissionSeeder,
} from '@bridges/iam/permission/ports/index.js';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class ReportingSeeder implements OnApplicationBootstrap {
  constructor(
    @Inject(IAM_BOUNDED_CONTEXT_SEEDER)
    private readonly boundedContextSeeder: IIamBoundedContextSeeder,
    @Inject(IAM_PERMISSION_SEEDER)
    private readonly permissionSeeder: IIamPermissionSeeder,
    /* #region customizations */
    private readonly seedReportCategoriesService: ReportingSeedReportCategoriesService,
    private readonly systemReportLoader: ReportingSystemReportLoaderService,
    /* #endregion customizations */
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.boundedContextSeeder.seedAll(boundedContexts, {
      conflictTarget: ['root'],
      conflictUpdateFields: ['name', 'sort', 'isActive'],
    });

    void this.permissionSeeder.seedAll(permissions, {
      conflictTarget: ['name'],
      conflictUpdateFields: ['boundedContextId'],
    });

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
