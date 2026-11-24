/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { SapIntegrationCreateSapSyncStateInput } from '@api/graphql.js';
import { SapIntegrationDrizzleSapSyncStateRepository } from '@app/sap-integration/sap-sync-state/infrastructure/drizzle/sap-integration-drizzle-sap-sync-state.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationCreateSapSyncStateService {
  constructor(private readonly repository: SapIntegrationDrizzleSapSyncStateRepository) {}

  async main(
    payload: SapIntegrationCreateSapSyncStateInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
