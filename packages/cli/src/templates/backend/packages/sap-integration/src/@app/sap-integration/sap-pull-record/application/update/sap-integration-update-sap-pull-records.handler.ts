/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  SapIntegrationSapPullRecord,
  SapIntegrationUpdateSapPullRecordsInput,
} from '@api/graphql.js';
import { SapIntegrationGetSapPullRecordsService } from '@app/sap-integration/sap-pull-record/application/get/sap-integration-get-sap-pull-records.service.js';
import { SapIntegrationUpdateSapPullRecordsService } from '@app/sap-integration/sap-pull-record/application/update/sap-integration-update-sap-pull-records.service.js';
import { SapIntegrationSapPullRecordFieldSchema } from '@app/sap-integration/sap-pull-record/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpdateSapPullRecordsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: SapIntegrationUpdateSapPullRecordsService,
    private readonly getService: SapIntegrationGetSapPullRecordsService,
  ) {}

  @EmitEvent('sapIntegration.sapPullRecord.updated')
  @ApplySchema({ schema: SapIntegrationSapPullRecordFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapPullRecordsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullRecord[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
