/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import {
  SapIntegrationCreateSapSyncStateInput,
  SapIntegrationSapSyncState,
  SapIntegrationUpdateSapSyncStateByIdInput,
} from '@api/graphql.js';
import { SapIntegrationFindSapSyncStateByIdService } from '@app/sap-integration/sap-sync-state/application/find/sap-integration-find-sap-sync-state-by-id.service.js';
import { SapIntegrationUpsertSapSyncStateService } from '@app/sap-integration/sap-sync-state/application/upsert/sap-integration-upsert-sap-sync-state.service.js';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain/index.js';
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
  @ApplySchema({ schema: SapIntegrationSapSyncStateFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapSyncStateByIdInput,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncState> {
    await this.upsertService.main(payload as SapIntegrationCreateSapSyncStateInput, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
