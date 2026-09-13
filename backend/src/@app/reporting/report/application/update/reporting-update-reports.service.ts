/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingUpdateReportsInput } from '@api/graphql';
import { ReportingDrizzleReportRepository } from '@app/reporting/report/infrastructure/drizzle/reporting-drizzle-report.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingUpdateReportsService {
  constructor(private readonly repository: ReportingDrizzleReportRepository) {}

  async main(
    payload: ReportingUpdateReportsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
