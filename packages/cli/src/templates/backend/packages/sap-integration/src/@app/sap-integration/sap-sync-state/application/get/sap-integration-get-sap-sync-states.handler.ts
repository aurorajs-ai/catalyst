/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { SapIntegrationSapSyncState } from '@api/graphql.js';
import { SapIntegrationGetSapSyncStatesService } from '@app/sap-integration/sap-sync-state/application/get/sap-integration-get-sap-sync-states.service.js';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationGetSapSyncStatesHandler {
  constructor(private readonly getService: SapIntegrationGetSapSyncStatesService) {}

  @Format(SapIntegrationSapSyncStateFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncState[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
