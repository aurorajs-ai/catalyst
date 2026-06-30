/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingUpdateReportsInput,
  ReportingReport
} from '@api/graphql';
import { ReportingGetReportsService, ReportingUpdateReportsService } from '@app/reporting/report';
import { ReportFieldSchema } from '@app/reporting/report/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingUpdateReportsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: ReportingUpdateReportsService,
    private readonly getService: ReportingGetReportsService,
  ) {}

  @EmitEvent('reporting.report.updated')
  @ApplySchema(ReportFieldSchema)
  async main(
    payload: ReportingUpdateReportsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReport[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
