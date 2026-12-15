/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import {
  ReportingCreateReportInput,
  ReportingReport,
  ReportingUpdateReportByIdInput,
  ReportingUpdateReportsInput,
} from '@api/graphql.js';
import { reportingReportFavoriteTable } from '@app/reporting/report-favorite/infrastructure/drizzle/reporting-drizzle-report-favorite.schema.js';
import { reportingReportTable } from '@app/reporting/report/infrastructure/drizzle/reporting-drizzle-report.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  LiteralObject,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';

@Injectable()
export class ReportingDrizzleReportRepository extends DrizzleCatalystRepository<
  typeof reportingReportTable.$inferSelect,
  ReportingReport,
  ReportingCreateReportInput,
  ReportingUpdateReportByIdInput,
  ReportingUpdateReportsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = reportingReportTable;
    this.queryKey = 'reportingReport';
    this.aggregateName = 'ReportingReport';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: ReportingCreateReportInput,
    model: typeof reportingReportTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.favoriteIds) && aggregate.favoriteIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        // favoriteIds carries IamAccount ids (the accounts that favorited this report) —
        // the pivot's join column is `account_id`, not `favorite_id` (the relation's
        // singular name does not name a column here). isFavorite uses the table's own
        // DB default (true), matching Sequelize's $add behavior.
        await connection
          .insert(reportingReportFavoriteTable)
          .values(
            aggregate.favoriteIds.map((accountId: string) => ({ accountId, reportId: model.id })),
          );
      } catch (error) {
        console.error('[Error] ReportingDrizzleReportRepository:', error);
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: ReportingUpdateReportByIdInput,
    model: typeof reportingReportTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.favoriteIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks = await connection.query.reportingReportFavorite.findMany({
          where: { reportId: { eq: model.id } },
        });
        // favoriteIds carries IamAccount ids — the pivot's join column is `account_id`.
        const existingAccountIds = existingLinks.map(
          (link: LiteralObject) => link.accountId as string,
        );
        const nextAccountIds = aggregate.favoriteIds as string[];
        const accountIdsToAdd = nextAccountIds.filter((id) => !existingAccountIds.includes(id));
        const accountIdsToRemove = existingAccountIds.filter((id) => !nextAccountIds.includes(id));

        if (accountIdsToAdd.length > 0) {
          await connection
            .insert(reportingReportFavoriteTable)
            .values(
              accountIdsToAdd.map((accountId: string) => ({ accountId, reportId: model.id })),
            );
        }

        if (accountIdsToRemove.length > 0) {
          await connection
            .delete(reportingReportFavoriteTable)
            .where(
              and(
                eq(reportingReportFavoriteTable.reportId, model.id),
                inArray(reportingReportFavoriteTable.accountId, accountIdsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] ReportingDrizzleReportRepository:', error);
      }
    }
  }
}
