/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationDrizzleSapPullRecordRepository } from '@app/sap-integration/sap-pull-record/infrastructure/drizzle/sap-integration-drizzle-sap-pull-record.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationDeleteSapPullRecordsService {
  constructor(private readonly repository: SapIntegrationDrizzleSapPullRecordRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const sapPullRecords = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (sapPullRecords.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
