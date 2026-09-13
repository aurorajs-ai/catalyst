/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingCreateReportInput } from '@api/graphql';
import { ReportingDrizzleReportRepository } from '@app/reporting/report/infrastructure/drizzle/reporting-drizzle-report.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingCreateReportService {
  constructor(private readonly repository: ReportingDrizzleReportRepository) {}

  async main(payload: ReportingCreateReportInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
