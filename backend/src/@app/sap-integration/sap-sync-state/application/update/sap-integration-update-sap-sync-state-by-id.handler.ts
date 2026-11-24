/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import {
  SapIntegrationSapSyncState,
  SapIntegrationUpdateSapSyncStateByIdInput,
} from '@api/graphql.js';
import { SapIntegrationFindSapSyncStateByIdService } from '@app/sap-integration/sap-sync-state/application/find/sap-integration-find-sap-sync-state-by-id.service.js';
import { SapIntegrationUpdateSapSyncStateByIdService } from '@app/sap-integration/sap-sync-state/application/update/sap-integration-update-sap-sync-state-by-id.service.js';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpdateSapSyncStateByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: SapIntegrationUpdateSapSyncStateByIdService,
    private readonly findByIdService: SapIntegrationFindSapSyncStateByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapSyncState.updated')
  @ApplySchema({ schema: SapIntegrationSapSyncStateFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapSyncStateByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncState> {
    const sapSyncState = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!sapSyncState) {
      throw new NotFoundException(`SapIntegrationSapSyncState with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, sapSyncState);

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
