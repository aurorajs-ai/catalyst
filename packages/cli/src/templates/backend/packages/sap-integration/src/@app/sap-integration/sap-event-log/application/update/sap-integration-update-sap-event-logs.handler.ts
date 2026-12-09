/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationSapEventLog, SapIntegrationUpdateSapEventLogsInput } from '@api/graphql.js';
import { SapIntegrationGetSapEventLogsService } from '@app/sap-integration/sap-event-log/application/get/sap-integration-get-sap-event-logs.service.js';
import { SapIntegrationUpdateSapEventLogsService } from '@app/sap-integration/sap-event-log/application/update/sap-integration-update-sap-event-logs.service.js';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpdateSapEventLogsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: SapIntegrationUpdateSapEventLogsService,
    private readonly getService: SapIntegrationGetSapEventLogsService,
  ) {}

  @EmitEvent('sapIntegration.sapEventLog.updated')
  @ApplySchema({ schema: SapIntegrationSapEventLogFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapEventLogsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapEventLog[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
