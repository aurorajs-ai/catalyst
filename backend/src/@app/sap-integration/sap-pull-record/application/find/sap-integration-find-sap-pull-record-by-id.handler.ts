/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationSapPullRecord } from '@api/graphql.js';
import { SapIntegrationFindSapPullRecordByIdService } from '@app/sap-integration/sap-pull-record/application/find/sap-integration-find-sap-pull-record-by-id.service.js';
import { SapIntegrationSapPullRecordFieldSchema } from '@app/sap-integration/sap-pull-record/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class SapIntegrationFindSapPullRecordByIdHandler {
  constructor(private readonly findByIdService: SapIntegrationFindSapPullRecordByIdService) {}

  @Format(SapIntegrationSapPullRecordFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullRecord> {
    const sapPullRecord = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!sapPullRecord) {
      throw new NotFoundException(`SapIntegrationSapPullRecord with id: ${id}, not found`);
    }

    return sapPullRecord;
  }
}
