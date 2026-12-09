/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationSapPullRecord } from '@api/graphql.js';
import { SapIntegrationDrizzleSapPullRecordRepository } from '@app/sap-integration/sap-pull-record/infrastructure/drizzle/sap-integration-drizzle-sap-pull-record.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationFindSapPullRecordByIdService {
  constructor(private readonly repository: SapIntegrationDrizzleSapPullRecordRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullRecord> {
    const sapPullRecord = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return sapPullRecord;
  }
}
