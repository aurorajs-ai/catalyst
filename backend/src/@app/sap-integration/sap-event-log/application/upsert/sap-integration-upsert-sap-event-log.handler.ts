/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import {
  SapIntegrationCreateSapEventLogInput,
  SapIntegrationSapEventLog,
  SapIntegrationUpdateSapEventLogByIdInput,
} from '@api/graphql.js';
import { SapIntegrationFindSapEventLogByIdService } from '@app/sap-integration/sap-event-log/application/find/sap-integration-find-sap-event-log-by-id.service.js';
import { SapIntegrationUpsertSapEventLogService } from '@app/sap-integration/sap-event-log/application/upsert/sap-integration-upsert-sap-event-log.service.js';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpsertSapEventLogHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly upsertService: SapIntegrationUpsertSapEventLogService,
    private readonly findByIdService: SapIntegrationFindSapEventLogByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapEventLog.upserted')
  @ApplySchema({ schema: SapIntegrationSapEventLogFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapEventLogByIdInput,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapEventLog> {
    await this.upsertService.main(payload as SapIntegrationCreateSapEventLogInput, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
