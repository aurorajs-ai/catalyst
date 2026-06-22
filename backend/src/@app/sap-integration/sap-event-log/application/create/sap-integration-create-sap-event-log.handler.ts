/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-event-log.aurora.yaml
 */
import { SapIntegrationCreateSapEventLogInput, SapIntegrationSapEventLog } from '@api/graphql';
import {
  SapIntegrationCreateSapEventLogService,
  SapIntegrationFindSapEventLogByIdService,
} from '@app/sap-integration/sap-event-log';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain';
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
  @ApplySchema(SapIntegrationSapEventLogFieldSchema)
  async main(
    payload: SapIntegrationCreateSapEventLogInput,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapEventLog> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
