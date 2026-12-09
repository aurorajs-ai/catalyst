/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import {
  SapIntegrationSapSyncState,
  SapIntegrationUpdateSapSyncStatesInput,
} from '@api/graphql.js';
import { SapIntegrationGetSapSyncStatesService } from '@app/sap-integration/sap-sync-state/application/get/sap-integration-get-sap-sync-states.service.js';
import { SapIntegrationUpdateSapSyncStatesService } from '@app/sap-integration/sap-sync-state/application/update/sap-integration-update-sap-sync-states.service.js';
import { SapIntegrationSapSyncStateFieldSchema } from '@app/sap-integration/sap-sync-state/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpdateSapSyncStatesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: SapIntegrationUpdateSapSyncStatesService,
    private readonly getService: SapIntegrationGetSapSyncStatesService,
  ) {}

  @EmitEvent('sapIntegration.sapSyncState.updated')
  @ApplySchema({ schema: SapIntegrationSapSyncStateFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapSyncStatesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapSyncState[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
