/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLog } from '@api/graphql.js';
import { SapIntegrationDeleteSapEventLogsService } from '@app/sap-integration/sap-event-log/application/delete/sap-integration-delete-sap-event-logs.service.js';
import { SapIntegrationGetSapEventLogsService } from '@app/sap-integration/sap-event-log/application/get/sap-integration-get-sap-event-logs.service.js';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationDeleteSapEventLogsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: SapIntegrationDeleteSapEventLogsService,
    private readonly getService: SapIntegrationGetSapEventLogsService,
  ) {}

  @EmitEvent('sapIntegration.sapEventLog.deleted')
  @Format(SapIntegrationSapEventLogFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapEventLog[]> {
    const sapEventLogs = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return sapEventLogs;
  }
}
