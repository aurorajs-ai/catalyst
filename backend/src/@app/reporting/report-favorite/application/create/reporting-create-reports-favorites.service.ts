/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingCreateReportFavoriteInput } from '@api/graphql';
import { ReportingSequelizeReportFavoriteRepository } from '@app/reporting/report-favorite';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingCreateReportsFavoritesService {
  constructor(private readonly repository: ReportingSequelizeReportFavoriteRepository) {}

  async main(
    payload: ReportingCreateReportFavoriteInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
