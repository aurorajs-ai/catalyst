/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { SapIntegrationSapPullRecord } from '@api/graphql.js';
import { SapIntegrationDeleteSapPullRecordByIdService } from '@app/sap-integration/sap-pull-record/application/delete/sap-integration-delete-sap-pull-record-by-id.service.js';
import { SapIntegrationFindSapPullRecordByIdService } from '@app/sap-integration/sap-pull-record/application/find/sap-integration-find-sap-pull-record-by-id.service.js';
import { SapIntegrationSapPullRecordFieldSchema } from '@app/sap-integration/sap-pull-record/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationDeleteSapPullRecordByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: SapIntegrationDeleteSapPullRecordByIdService,
    private readonly findByIdService: SapIntegrationFindSapPullRecordByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapPullRecord.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return sapPullRecord;
  }
}
