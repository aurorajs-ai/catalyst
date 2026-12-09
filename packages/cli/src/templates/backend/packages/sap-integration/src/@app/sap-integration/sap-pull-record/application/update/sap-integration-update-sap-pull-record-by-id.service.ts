/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationUpdateSapPullRecordByIdInput } from '@api/graphql.js';
import { SapIntegrationDrizzleSapPullRecordRepository } from '@app/sap-integration/sap-pull-record/infrastructure/drizzle/sap-integration-drizzle-sap-pull-record.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationUpdateSapPullRecordByIdService {
  constructor(private readonly repository: SapIntegrationDrizzleSapPullRecordRepository) {}

  async main(
    payload: SapIntegrationUpdateSapPullRecordByIdInput,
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
