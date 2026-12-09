/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationSapPullRecord } from '@api/graphql.js';
import { SapIntegrationGetSapPullRecordsService } from '@app/sap-integration/sap-pull-record/application/get/sap-integration-get-sap-pull-records.service.js';
import { SapIntegrationSapPullRecordFieldSchema } from '@app/sap-integration/sap-pull-record/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationGetSapPullRecordsHandler {
  constructor(private readonly getService: SapIntegrationGetSapPullRecordsService) {}

  @Format(SapIntegrationSapPullRecordFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullRecord[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
