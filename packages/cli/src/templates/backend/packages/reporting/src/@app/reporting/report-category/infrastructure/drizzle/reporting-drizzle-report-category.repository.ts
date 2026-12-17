/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import {
  ReportingCreateReportCategoryInput,
  ReportingReportCategory,
  ReportingUpdateReportCategoriesInput,
  ReportingUpdateReportCategoryByIdInput,
} from '@api/graphql.js';
import { reportingReportCategoryTable } from '@app/reporting/report-category/infrastructure/drizzle/reporting-drizzle-report-category.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ReportingDrizzleReportCategoryRepository extends DrizzleCatalystRepository<
  typeof reportingReportCategoryTable.$inferSelect,
  ReportingReportCategory,
  ReportingCreateReportCategoryInput,
  ReportingUpdateReportCategoryByIdInput,
  ReportingUpdateReportCategoriesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = reportingReportCategoryTable;
    this.queryKey = 'reportingReportCategory';
    this.aggregateName = 'ReportingReportCategory';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
