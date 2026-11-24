/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { SapIntegrationDrizzleSapPullSourceRepository } from '@app/sap-integration/sap-pull-source/infrastructure/drizzle/sap-integration-drizzle-sap-pull-source.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationDeleteSapPullSourceByIdService {
  constructor(private readonly repository: SapIntegrationDrizzleSapPullSourceRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const sapPullSource = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(sapPullSource.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
