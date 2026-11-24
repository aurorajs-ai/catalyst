/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationSapPullRecord } from '@api/graphql.js';
import { SapIntegrationDeleteSapPullRecordsService } from '@app/sap-integration/sap-pull-record/application/delete/sap-integration-delete-sap-pull-records.service.js';
import { SapIntegrationGetSapPullRecordsService } from '@app/sap-integration/sap-pull-record/application/get/sap-integration-get-sap-pull-records.service.js';
import { SapIntegrationSapPullRecordFieldSchema } from '@app/sap-integration/sap-pull-record/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationDeleteSapPullRecordsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: SapIntegrationDeleteSapPullRecordsService,
    private readonly getService: SapIntegrationGetSapPullRecordsService,
  ) {}

  @EmitEvent('sapIntegration.sapPullRecord.deleted')
  @Format(SapIntegrationSapPullRecordFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullRecord[]> {
    const sapPullRecords = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return sapPullRecords;
  }
}
