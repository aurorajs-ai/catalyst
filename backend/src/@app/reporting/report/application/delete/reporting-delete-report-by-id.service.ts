/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingDrizzleReportRepository } from '@app/reporting/report/infrastructure/drizzle/reporting-drizzle-report.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ReportingDeleteReportByIdService {
  constructor(private readonly repository: ReportingDrizzleReportRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const report = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!report) throw new NotFoundException('ReportingReport not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
