/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { SapIntegrationCreateSapSyncStateInput, SapIntegrationSapSyncState } from '@api/graphql';
import {
  SapIntegrationCreateSapSyncStateService,
  SapIntegrationFindSapSyncStateByIdService,
} from '@app/sap-integration/sap-sync-state';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain';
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
  @ApplySchema(SapIntegrationSapSyncStateFieldSchema)
  async main(
    payload: SapIntegrationCreateSapSyncStateInput,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncState> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
