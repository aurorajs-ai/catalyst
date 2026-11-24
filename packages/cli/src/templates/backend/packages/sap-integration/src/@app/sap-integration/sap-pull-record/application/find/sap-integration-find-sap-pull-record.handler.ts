/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationSapPullRecord } from '@api/graphql.js';
import { SapIntegrationFindSapPullRecordService } from '@app/sap-integration/sap-pull-record/application/find/sap-integration-find-sap-pull-record.service.js';
import { SapIntegrationSapPullRecordFieldSchema } from '@app/sap-integration/sap-pull-record/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class SapIntegrationFindSapPullRecordHandler {
  constructor(private readonly findService: SapIntegrationFindSapPullRecordService) {}

  @Format(SapIntegrationSapPullRecordFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullRecord> {
    const sapPullRecord = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!sapPullRecord) {
      throw new NotFoundException(`SapIntegrationSapPullRecord not found`);
    }

    return sapPullRecord;
  }
}
