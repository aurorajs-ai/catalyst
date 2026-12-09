/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { SapIntegrationSapSyncError } from '@api/graphql.js';
import { SapIntegrationDeleteSapSyncErrorByIdService } from '@app/sap-integration/sap-sync-error/application/delete/sap-integration-delete-sap-sync-error-by-id.service.js';
import { SapIntegrationFindSapSyncErrorByIdService } from '@app/sap-integration/sap-sync-error/application/find/sap-integration-find-sap-sync-error-by-id.service.js';
import { SapIntegrationSapSyncErrorFieldSchema } from '@app/sap-integration/sap-sync-error/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationDeleteSapSyncErrorByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: SapIntegrationDeleteSapSyncErrorByIdService,
    private readonly findByIdService: SapIntegrationFindSapSyncErrorByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapSyncError.deleted')
  @Format(SapIntegrationSapSyncErrorFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncError> {
    const sapSyncError = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!sapSyncError) {
      throw new NotFoundException(`SapIntegrationSapSyncError with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return sapSyncError;
  }
}
