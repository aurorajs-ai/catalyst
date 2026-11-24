/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { SapIntegrationSapSyncState } from '@api/graphql.js';
import { SapIntegrationDeleteSapSyncStatesService } from '@app/sap-integration/sap-sync-state/application/delete/sap-integration-delete-sap-sync-states.service.js';
import { SapIntegrationGetSapSyncStatesService } from '@app/sap-integration/sap-sync-state/application/get/sap-integration-get-sap-sync-states.service.js';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationDeleteSapSyncStatesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: SapIntegrationDeleteSapSyncStatesService,
    private readonly getService: SapIntegrationGetSapSyncStatesService,
  ) {}

  @EmitEvent('sapIntegration.sapSyncState.deleted')
  @Format(SapIntegrationSapSyncStateFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncState[]> {
    const sapSyncStates = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return sapSyncStates;
  }
}
