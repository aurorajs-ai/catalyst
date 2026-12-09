/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { SapIntegrationSapSyncError } from '@api/graphql.js';
import { SapIntegrationFindSapSyncErrorByIdService } from '@app/sap-integration/sap-sync-error/application/find/sap-integration-find-sap-sync-error-by-id.service.js';
import { SapIntegrationSapSyncErrorFieldSchema } from '@app/sap-integration/sap-sync-error/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class SapIntegrationFindSapSyncErrorByIdHandler {
  constructor(private readonly findByIdService: SapIntegrationFindSapSyncErrorByIdService) {}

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

    return sapSyncError;
  }
}
