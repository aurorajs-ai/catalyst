/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { SapIntegrationUpdateSapSyncStatesInput } from '@api/graphql.js';
import { SapIntegrationDrizzleSapSyncStateRepository } from '@app/sap-integration/sap-sync-state/infrastructure/drizzle/sap-integration-drizzle-sap-sync-state.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationUpdateSapSyncStatesService {
  constructor(private readonly repository: SapIntegrationDrizzleSapSyncStateRepository) {}

  async main(
    payload: SapIntegrationUpdateSapSyncStatesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
