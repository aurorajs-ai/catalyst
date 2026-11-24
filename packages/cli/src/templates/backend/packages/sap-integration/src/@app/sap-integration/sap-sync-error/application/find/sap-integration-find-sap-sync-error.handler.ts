/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { SapIntegrationSapSyncError } from '@api/graphql.js';
import { SapIntegrationFindSapSyncErrorService } from '@app/sap-integration/sap-sync-error/application/find/sap-integration-find-sap-sync-error.service.js';
import { SapIntegrationSapSyncErrorFieldSchema } from '@app/sap-integration/sap-sync-error/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class SapIntegrationFindSapSyncErrorHandler {
  constructor(private readonly findService: SapIntegrationFindSapSyncErrorService) {}

  @Format(SapIntegrationSapSyncErrorFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncError> {
    const sapSyncError = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!sapSyncError) {
      throw new NotFoundException(`SapIntegrationSapSyncError not found`);
    }

    return sapSyncError;
  }
}
