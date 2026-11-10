/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.module.yaml
 */
import { ReportingCreateReportInput } from '@api/graphql.js';
import { ReportingDrizzleReportRepository } from '@app/reporting/report/infrastructure/drizzle/reporting-drizzle-report.repository.js';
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
