/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import {
  SapIntegrationCreateSapSyncStateInput,
  SapIntegrationSapSyncState,
  SapIntegrationUpdateSapSyncStateByIdInput,
} from '@api/graphql';
import {
  SapIntegrationFindSapSyncStateByIdService,
  SapIntegrationUpsertSapSyncStateService,
} from '@app/sap-integration/sap-sync-state';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpsertSapSyncStateHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly upsertService: SapIntegrationUpsertSapSyncStateService,
    private readonly findByIdService: SapIntegrationFindSapSyncStateByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapSyncState.upserted')
  @ApplySchema(SapIntegrationSapSyncStateFieldSchema)
  async main(
    payload: SapIntegrationUpdateSapSyncStateByIdInput,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncState> {
    await this.upsertService.main(payload as SapIntegrationCreateSapSyncStateInput, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
