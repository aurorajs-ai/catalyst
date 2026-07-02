/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import {
  ReportingCreateReportCategoryInput,
  ReportingReportCategory,
  ReportingUpdateReportCategoriesInput,
  ReportingUpdateReportCategoryByIdInput,
} from '@api/graphql';
import { ReportingReportCategoryModel } from '@app/reporting/report-category';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class ReportingSequelizeReportCategoryRepository extends SequelizeCatalystRepository<
  ReportingReportCategoryModel,
  ReportingReportCategory,
  ReportingCreateReportCategoryInput,
  ReportingUpdateReportCategoryByIdInput,
  ReportingUpdateReportCategoriesInput
> {
  constructor(
    @InjectModel(ReportingReportCategoryModel)
    public readonly repository: typeof ReportingReportCategoryModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
