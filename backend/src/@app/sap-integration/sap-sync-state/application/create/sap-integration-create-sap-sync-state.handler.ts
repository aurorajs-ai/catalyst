/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { SapIntegrationCreateSapSyncStateInput, SapIntegrationSapSyncState } from '@api/graphql.js';
import { SapIntegrationCreateSapSyncStateService } from '@app/sap-integration/sap-sync-state/application/create/sap-integration-create-sap-sync-state.service.js';
import { SapIntegrationFindSapSyncStateByIdService } from '@app/sap-integration/sap-sync-state/application/find/sap-integration-find-sap-sync-state-by-id.service.js';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationCreateSapSyncStateHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: SapIntegrationCreateSapSyncStateService,
    private readonly findByIdService: SapIntegrationFindSapSyncStateByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapSyncState.created')
  @ApplySchema({ schema: SapIntegrationSapSyncStateFieldSchema, operation: 'create' })
  async main(
    payload: SapIntegrationCreateSapSyncStateInput,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncState> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
