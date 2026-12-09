/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { SapIntegrationDrizzleSapSyncStateRepository } from '@app/sap-integration/sap-sync-state/infrastructure/drizzle/sap-integration-drizzle-sap-sync-state.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationDeleteSapSyncStatesService {
  constructor(private readonly repository: SapIntegrationDrizzleSapSyncStateRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const sapSyncStates = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (sapSyncStates.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
