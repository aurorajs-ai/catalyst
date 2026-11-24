/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { SapIntegrationSapSyncState } from '@api/graphql.js';
import { SapIntegrationDeleteSapSyncStateByIdService } from '@app/sap-integration/sap-sync-state/application/delete/sap-integration-delete-sap-sync-state-by-id.service.js';
import { SapIntegrationFindSapSyncStateByIdService } from '@app/sap-integration/sap-sync-state/application/find/sap-integration-find-sap-sync-state-by-id.service.js';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationDeleteSapSyncStateByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: SapIntegrationDeleteSapSyncStateByIdService,
    private readonly findByIdService: SapIntegrationFindSapSyncStateByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapSyncState.deleted')
  @Format(SapIntegrationSapSyncStateFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncState> {
    const sapSyncState = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!sapSyncState) {
      throw new NotFoundException(`SapIntegrationSapSyncState with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return sapSyncState;
  }
}
