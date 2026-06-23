/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { SapIntegrationSequelizeSapSyncStateRepository } from '@app/sap-integration/sap-sync-state';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationDeleteSapSyncStateByIdService {
  constructor(private readonly repository: SapIntegrationSequelizeSapSyncStateRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const sapSyncState = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(sapSyncState.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
