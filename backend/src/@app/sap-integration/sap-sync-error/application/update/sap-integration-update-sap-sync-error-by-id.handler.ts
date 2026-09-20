/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import {
  SapIntegrationSapSyncError,
  SapIntegrationUpdateSapSyncErrorByIdInput,
} from '@api/graphql.js';
import { SapIntegrationFindSapSyncErrorByIdService } from '@app/sap-integration/sap-sync-error/application/find/sap-integration-find-sap-sync-error-by-id.service.js';
import { SapIntegrationUpdateSapSyncErrorByIdService } from '@app/sap-integration/sap-sync-error/application/update/sap-integration-update-sap-sync-error-by-id.service.js';
import { SapIntegrationSapSyncErrorFieldSchema } from '@app/sap-integration/sap-sync-error/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpdateSapSyncErrorByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: SapIntegrationUpdateSapSyncErrorByIdService,
    private readonly findByIdService: SapIntegrationFindSapSyncErrorByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapSyncError.updated')
  @ApplySchema({ schema: SapIntegrationSapSyncErrorFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapSyncErrorByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncError> {
    const sapSyncError = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!sapSyncError) {
      throw new NotFoundException(`SapIntegrationSapSyncError with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, sapSyncError);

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
