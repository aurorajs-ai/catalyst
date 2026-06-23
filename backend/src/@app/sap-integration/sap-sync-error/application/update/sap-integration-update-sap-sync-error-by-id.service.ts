/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import { SapIntegrationUpdateSapSyncErrorByIdInput } from '@api/graphql';
import { SapIntegrationSequelizeSapSyncErrorRepository } from '@app/sap-integration/sap-sync-error';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationUpdateSapSyncErrorByIdService {
  constructor(private readonly repository: SapIntegrationSequelizeSapSyncErrorRepository) {}

  async main(
    payload: SapIntegrationUpdateSapSyncErrorByIdInput,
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
