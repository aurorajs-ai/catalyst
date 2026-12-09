/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingDrizzleReportRepository } from '@app/reporting/report/infrastructure/drizzle/reporting-drizzle-report.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { ReportingCreateReportPayload } from '../reporting-report.payload-types.js';

@Injectable()
export class ReportingCreateReportService {
  constructor(private readonly repository: ReportingDrizzleReportRepository) {}

  async main(payload: ReportingCreateReportPayload, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
