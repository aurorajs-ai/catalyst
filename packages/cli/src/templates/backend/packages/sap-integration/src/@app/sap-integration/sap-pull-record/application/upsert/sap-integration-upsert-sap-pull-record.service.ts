/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationCreateSapPullRecordInput } from '@api/graphql.js';
import { SapIntegrationDrizzleSapPullRecordRepository } from '@app/sap-integration/sap-pull-record/infrastructure/drizzle/sap-integration-drizzle-sap-pull-record.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationUpsertSapPullRecordService {
  constructor(private readonly repository: SapIntegrationDrizzleSapPullRecordRepository) {}

  async main(
    payload: SapIntegrationCreateSapPullRecordInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.upsert(payload, {
      upsertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
