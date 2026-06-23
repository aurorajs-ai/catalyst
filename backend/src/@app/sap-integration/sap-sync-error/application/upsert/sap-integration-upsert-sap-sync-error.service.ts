/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import { SapIntegrationCreateSapSyncErrorInput } from '@api/graphql';
import { SapIntegrationSequelizeSapSyncErrorRepository } from '@app/sap-integration/sap-sync-error';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationUpsertSapSyncErrorService {
  constructor(private readonly repository: SapIntegrationSequelizeSapSyncErrorRepository) {}

  async main(
    payload: SapIntegrationCreateSapSyncErrorInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.upsert(payload, {
      upsertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
