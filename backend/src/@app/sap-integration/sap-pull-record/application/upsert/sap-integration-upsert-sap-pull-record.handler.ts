/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  SapIntegrationCreateSapPullRecordInput,
  SapIntegrationSapPullRecord,
  SapIntegrationUpdateSapPullRecordByIdInput,
} from '@api/graphql.js';
import { SapIntegrationFindSapPullRecordByIdService } from '@app/sap-integration/sap-pull-record/application/find/sap-integration-find-sap-pull-record-by-id.service.js';
import { SapIntegrationUpsertSapPullRecordService } from '@app/sap-integration/sap-pull-record/application/upsert/sap-integration-upsert-sap-pull-record.service.js';
import { SapIntegrationSapPullRecordFieldSchema } from '@app/sap-integration/sap-pull-record/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpsertSapPullRecordHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly upsertService: SapIntegrationUpsertSapPullRecordService,
    private readonly findByIdService: SapIntegrationFindSapPullRecordByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapPullRecord.upserted')
  @ApplySchema({ schema: SapIntegrationSapPullRecordFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapPullRecordByIdInput,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullRecord> {
    await this.upsertService.main(payload as SapIntegrationCreateSapPullRecordInput, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
