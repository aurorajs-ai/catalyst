/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  SapIntegrationSapPullRecord,
  SapIntegrationUpdateSapPullRecordByIdInput,
} from '@api/graphql.js';
import { SapIntegrationFindSapPullRecordByIdService } from '@app/sap-integration/sap-pull-record/application/find/sap-integration-find-sap-pull-record-by-id.service.js';
import { SapIntegrationUpdateSapPullRecordByIdService } from '@app/sap-integration/sap-pull-record/application/update/sap-integration-update-sap-pull-record-by-id.service.js';
import { SapIntegrationSapPullRecordFieldSchema } from '@app/sap-integration/sap-pull-record/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpdateSapPullRecordByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: SapIntegrationUpdateSapPullRecordByIdService,
    private readonly findByIdService: SapIntegrationFindSapPullRecordByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapPullRecord.updated')
  @ApplySchema({ schema: SapIntegrationSapPullRecordFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapPullRecordByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullRecord> {
    const sapPullRecord = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!sapPullRecord) {
      throw new NotFoundException(`SapIntegrationSapPullRecord with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, sapPullRecord);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
