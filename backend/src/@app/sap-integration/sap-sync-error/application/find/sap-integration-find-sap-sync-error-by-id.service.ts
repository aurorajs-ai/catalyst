/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import { SapIntegrationSapSyncError } from '@api/graphql';
import { SapIntegrationSequelizeSapSyncErrorRepository } from '@app/sap-integration/sap-sync-error';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationFindSapSyncErrorByIdService {
  constructor(private readonly repository: SapIntegrationSequelizeSapSyncErrorRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncError> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
