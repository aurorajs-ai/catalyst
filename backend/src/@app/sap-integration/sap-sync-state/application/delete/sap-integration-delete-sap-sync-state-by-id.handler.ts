/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { SapIntegrationSapSyncState } from '@api/graphql';
import {
  SapIntegrationDeleteSapSyncStateByIdService,
  SapIntegrationFindSapSyncStateByIdService,
} from '@app/sap-integration/sap-sync-state';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain';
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
