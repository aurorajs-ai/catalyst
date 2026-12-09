/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReport } from '@api/graphql.js';
import { ReportingDrizzleReportRepository } from '@app/reporting/report/infrastructure/drizzle/reporting-drizzle-report.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingFindReportByIdService {
  constructor(private readonly repository: ReportingDrizzleReportRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReport> {
    const report = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return report;
  }
}
