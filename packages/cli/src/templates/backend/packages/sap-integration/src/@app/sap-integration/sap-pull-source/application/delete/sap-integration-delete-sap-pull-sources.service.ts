/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { SapIntegrationDrizzleSapPullSourceRepository } from '@app/sap-integration/sap-pull-source/infrastructure/drizzle/sap-integration-drizzle-sap-pull-source.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationDeleteSapPullSourcesService {
  constructor(private readonly repository: SapIntegrationDrizzleSapPullSourceRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const sapPullSources = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (sapPullSources.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
