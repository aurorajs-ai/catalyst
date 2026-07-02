/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import {
  ReportingCreateReportFavoriteInput,
  ReportingReportFavorite,
  ReportingUpdateReportFavoriteByIdInput,
  ReportingUpdateReportsFavoritesInput,
} from '@api/graphql';
import { ReportingReportFavoriteModel } from '@app/reporting/report-favorite';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class ReportingSequelizeReportFavoriteRepository extends SequelizeCatalystRepository<
  ReportingReportFavoriteModel,
  ReportingReportFavorite,
  ReportingCreateReportFavoriteInput,
  ReportingUpdateReportFavoriteByIdInput,
  ReportingUpdateReportsFavoritesInput
> {
  constructor(
    @InjectModel(ReportingReportFavoriteModel)
    public readonly repository: typeof ReportingReportFavoriteModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
