/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingCreateReportInput } from '@api/graphql';
import { ReportingSequelizeReportRepository } from '@app/reporting/report';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingCreateReportService {
  constructor(private readonly repository: ReportingSequelizeReportRepository) {}

  async main(payload: ReportingCreateReportInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
