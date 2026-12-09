/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { SapIntegrationCreateSapEventLogInput, SapIntegrationSapEventLog } from '@api/graphql.js';
import { SapIntegrationCreateSapEventLogService } from '@app/sap-integration/sap-event-log/application/create/sap-integration-create-sap-event-log.service.js';
import { SapIntegrationFindSapEventLogByIdService } from '@app/sap-integration/sap-event-log/application/find/sap-integration-find-sap-event-log-by-id.service.js';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationCreateSapEventLogHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: SapIntegrationCreateSapEventLogService,
    private readonly findByIdService: SapIntegrationFindSapEventLogByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapEventLog.created')
  @ApplySchema({ schema: SapIntegrationSapEventLogFieldSchema, operation: 'create' })
  async main(
    payload: SapIntegrationCreateSapEventLogInput,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapEventLog> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
