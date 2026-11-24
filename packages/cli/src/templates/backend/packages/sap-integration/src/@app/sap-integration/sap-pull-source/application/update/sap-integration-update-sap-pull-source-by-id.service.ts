/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { SapIntegrationUpdateSapPullSourceByIdInput } from '@api/graphql.js';
import { SapIntegrationDrizzleSapPullSourceRepository } from '@app/sap-integration/sap-pull-source/infrastructure/drizzle/sap-integration-drizzle-sap-pull-source.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationUpdateSapPullSourceByIdService {
  constructor(private readonly repository: SapIntegrationDrizzleSapPullSourceRepository) {}

  async main(
    payload: SapIntegrationUpdateSapPullSourceByIdInput,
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
