/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  SapIntegrationCreateSapPullRecordInput,
  SapIntegrationSapPullRecord,
} from '@api/graphql.js';
import { SapIntegrationCreateSapPullRecordService } from '@app/sap-integration/sap-pull-record/application/create/sap-integration-create-sap-pull-record.service.js';
import { SapIntegrationFindSapPullRecordByIdService } from '@app/sap-integration/sap-pull-record/application/find/sap-integration-find-sap-pull-record-by-id.service.js';
import { SapIntegrationSapPullRecordFieldSchema } from '@app/sap-integration/sap-pull-record/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationCreateSapPullRecordHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: SapIntegrationCreateSapPullRecordService,
    private readonly findByIdService: SapIntegrationFindSapPullRecordByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapPullRecord.created')
  @ApplySchema({ schema: SapIntegrationSapPullRecordFieldSchema, operation: 'create' })
  async main(
    payload: SapIntegrationCreateSapPullRecordInput,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullRecord> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
