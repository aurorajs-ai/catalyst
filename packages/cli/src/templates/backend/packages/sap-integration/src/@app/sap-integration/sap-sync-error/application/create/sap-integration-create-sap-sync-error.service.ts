/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { SapIntegrationCreateSapSyncErrorInput } from '@api/graphql.js';
import { SapIntegrationDrizzleSapSyncErrorRepository } from '@app/sap-integration/sap-sync-error/infrastructure/drizzle/sap-integration-drizzle-sap-sync-error.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationCreateSapSyncErrorService {
  constructor(private readonly repository: SapIntegrationDrizzleSapSyncErrorRepository) {}

  async main(
    payload: SapIntegrationCreateSapSyncErrorInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
