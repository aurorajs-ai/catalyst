/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import {
  ReportingReport,
  ReportingCreateReportInput,
  ReportingUpdateReportByIdInput,
  ReportingUpdateReportsInput,
} from '@api/graphql';
import { ReportingReportModel } from '@app/reporting/report';
import {
  AuditingRunner,
  ICriteria,
  LiteralObject,
  SequelizeCatalystRepository,
} from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class ReportingSequelizeReportRepository extends SequelizeCatalystRepository<
  ReportingReportModel,
  ReportingReport,
  ReportingCreateReportInput,
  ReportingUpdateReportByIdInput,
  ReportingUpdateReportsInput
> {
  constructor(
    @InjectModel(ReportingReportModel)
    public readonly repository: typeof ReportingReportModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }

  // hook called after create aggregate
  async createdAggregateHook(
    aggregate: ReportingCreateReportInput,
    model: ReportingReportModel,
    createOptions: LiteralObject,
  ): Promise<void> {
    // add many to many relation
    if (Array.isArray(aggregate?.favoriteIds) && aggregate.favoriteIds.length > 0) {
      try {
        await model.$add('favorites', aggregate.favoriteIds, createOptions);
      } catch (error) {
        console.error('[Error] ReportingSequelizeReportRepository:', error);
      }
    }
  }

  // hook called after create aggregate
  async updatedByIdAggregateHook(
    aggregate: ReportingUpdateReportByIdInput,
    model: ReportingReportModel,
    updateByIdOptions: LiteralObject,
  ): Promise<void> {
    // set many to many relation
    if (Array.isArray(aggregate?.favoriteIds)) {
      try {
        await model.$set('favorites', aggregate.favoriteIds, updateByIdOptions);
      } catch (error) {
        console.error('[Error] ReportingSequelizeReportRepository:', error);
      }
    }
  }
}
