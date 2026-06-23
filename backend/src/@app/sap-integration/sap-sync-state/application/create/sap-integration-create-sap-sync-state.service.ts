/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { SapIntegrationCreateSapSyncStateInput } from '@api/graphql';
import { SapIntegrationSequelizeSapSyncStateRepository } from '@app/sap-integration/sap-sync-state';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationCreateSapSyncStateService {
  constructor(private readonly repository: SapIntegrationSequelizeSapSyncStateRepository) {}

  async main(
    payload: SapIntegrationCreateSapSyncStateInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
