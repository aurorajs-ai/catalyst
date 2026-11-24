/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { SapIntegrationCreateSapSyncErrorInput, SapIntegrationSapSyncError } from '@api/graphql.js';
import { SapIntegrationCreateSapSyncErrorService } from '@app/sap-integration/sap-sync-error/application/create/sap-integration-create-sap-sync-error.service.js';
import { SapIntegrationFindSapSyncErrorByIdService } from '@app/sap-integration/sap-sync-error/application/find/sap-integration-find-sap-sync-error-by-id.service.js';
import { SapIntegrationSapSyncErrorFieldSchema } from '@app/sap-integration/sap-sync-error/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationCreateSapSyncErrorHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: SapIntegrationCreateSapSyncErrorService,
    private readonly findByIdService: SapIntegrationFindSapSyncErrorByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapSyncError.created')
  @ApplySchema({ schema: SapIntegrationSapSyncErrorFieldSchema, operation: 'create' })
  async main(
    payload: SapIntegrationCreateSapSyncErrorInput,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncError> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
