/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationCreateSapPullRecordInput } from '@api/graphql.js';
import { SapIntegrationCreateSapPullRecordsService } from '@app/sap-integration/sap-pull-record/application/create/sap-integration-create-sap-pull-records.service.js';
import { SapIntegrationSapPullRecordFieldSchema } from '@app/sap-integration/sap-pull-record/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationCreateSapPullRecordsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: SapIntegrationCreateSapPullRecordsService,
  ) {}

  @EmitEvent('sapIntegration.sapPullRecord.created', { returnInputPayload: true })
  @ApplySchema({ schema: SapIntegrationSapPullRecordFieldSchema, operation: 'create' })
  async main(
    payload: SapIntegrationCreateSapPullRecordInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
