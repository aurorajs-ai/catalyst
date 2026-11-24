/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { SapIntegrationDrizzleSapSyncErrorRepository } from '@app/sap-integration/sap-sync-error/infrastructure/drizzle/sap-integration-drizzle-sap-sync-error.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationDeleteSapSyncErrorsService {
  constructor(private readonly repository: SapIntegrationDrizzleSapSyncErrorRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const sapSyncErrors = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (sapSyncErrors.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
