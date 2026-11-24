/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 */
import {
  ReportingCreateReportFavoriteInput,
  ReportingReportFavorite,
  ReportingUpdateReportFavoriteByIdInput,
  ReportingUpdateReportsFavoritesInput,
} from '@api/graphql.js';
import { reportingReportFavoriteTable } from '@app/reporting/report-favorite/infrastructure/drizzle/reporting-drizzle-report-favorite.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ReportingDrizzleReportFavoriteRepository extends DrizzleCatalystRepository<
  typeof reportingReportFavoriteTable.$inferSelect,
  ReportingReportFavorite,
  ReportingCreateReportFavoriteInput,
  ReportingUpdateReportFavoriteByIdInput,
  ReportingUpdateReportsFavoritesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = reportingReportFavoriteTable;
    this.queryKey = 'reportingReportFavorite';
    this.aggregateName = 'ReportingReportFavorite';
  }
}
