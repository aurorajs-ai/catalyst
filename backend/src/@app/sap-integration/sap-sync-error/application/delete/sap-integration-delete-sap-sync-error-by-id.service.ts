/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { SapIntegrationDrizzleSapSyncErrorRepository } from '@app/sap-integration/sap-sync-error/infrastructure/drizzle/sap-integration-drizzle-sap-sync-error.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class SapIntegrationDeleteSapSyncErrorByIdService {
  constructor(private readonly repository: SapIntegrationDrizzleSapSyncErrorRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const sapSyncError = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!sapSyncError) throw new NotFoundException('SapIntegrationSapSyncError not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
