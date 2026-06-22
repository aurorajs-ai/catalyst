/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { SapIntegrationUpdateSapSyncStateByIdInput } from '@api/graphql';
import { SapIntegrationSequelizeSapSyncStateRepository } from '@app/sap-integration/sap-sync-state';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationUpdateSapSyncStateByIdService {
  constructor(private readonly repository: SapIntegrationSequelizeSapSyncStateRepository) {}

  async main(
    payload: SapIntegrationUpdateSapSyncStateByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
