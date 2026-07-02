/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingReport } from '@api/graphql';
import { ReportingSequelizeReportRepository } from '@app/reporting/report';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingFindReportByIdService {
  constructor(private readonly repository: ReportingSequelizeReportRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReport> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
