/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { SapIntegrationSapSyncState } from '@api/graphql.js';
import { SapIntegrationFindSapSyncStateByIdService } from '@app/sap-integration/sap-sync-state/application/find/sap-integration-find-sap-sync-state-by-id.service.js';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class SapIntegrationFindSapSyncStateByIdHandler {
  constructor(private readonly findByIdService: SapIntegrationFindSapSyncStateByIdService) {}

  @Format(SapIntegrationSapSyncStateFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncState> {
    const sapSyncState = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!sapSyncState) {
      throw new NotFoundException(`SapIntegrationSapSyncState with id: ${id}, not found`);
    }

    return sapSyncState;
  }
}
