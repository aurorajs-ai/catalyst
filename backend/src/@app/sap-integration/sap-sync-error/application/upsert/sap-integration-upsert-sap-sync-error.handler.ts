/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import {
  SapIntegrationCreateSapSyncErrorInput,
  SapIntegrationSapSyncError,
  SapIntegrationUpdateSapSyncErrorByIdInput,
} from '@api/graphql.js';
import { SapIntegrationFindSapSyncErrorByIdService } from '@app/sap-integration/sap-sync-error/application/find/sap-integration-find-sap-sync-error-by-id.service.js';
import { SapIntegrationUpsertSapSyncErrorService } from '@app/sap-integration/sap-sync-error/application/upsert/sap-integration-upsert-sap-sync-error.service.js';
import { SapIntegrationSapSyncErrorFieldSchema } from '@app/sap-integration/sap-sync-error/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpsertSapSyncErrorHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly upsertService: SapIntegrationUpsertSapSyncErrorService,
    private readonly findByIdService: SapIntegrationFindSapSyncErrorByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapSyncError.upserted')
  @ApplySchema({ schema: SapIntegrationSapSyncErrorFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapSyncErrorByIdInput,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncError> {
    await this.upsertService.main(payload as SapIntegrationCreateSapSyncErrorInput, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
