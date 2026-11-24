/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { SapIntegrationSapSyncState } from '@api/graphql.js';
import { SapIntegrationFindSapSyncStateService } from '@app/sap-integration/sap-sync-state/application/find/sap-integration-find-sap-sync-state.service.js';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class SapIntegrationFindSapSyncStateHandler {
  constructor(private readonly findService: SapIntegrationFindSapSyncStateService) {}

  @Format(SapIntegrationSapSyncStateFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncState> {
    const sapSyncState = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!sapSyncState) {
      throw new NotFoundException(`SapIntegrationSapSyncState not found`);
    }

    return sapSyncState;
  }
}
