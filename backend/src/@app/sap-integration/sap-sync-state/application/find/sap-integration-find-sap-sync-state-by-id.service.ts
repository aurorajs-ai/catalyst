/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { SapIntegrationSapSyncState } from '@api/graphql';
import { SapIntegrationSequelizeSapSyncStateRepository } from '@app/sap-integration/sap-sync-state';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationFindSapSyncStateByIdService {
  constructor(private readonly repository: SapIntegrationSequelizeSapSyncStateRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncState> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
