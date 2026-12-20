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
    // The DELETE removes every row matching `where` and ignores `limit`, `offset`, `order` and
    // `aggregation`: the rows returned and emitted must be those same rows. The read keeps `where`
    // and `relations` only (`relations` loads children and never removes a parent row), and sets
    // each only when present: the Query DSL validator rejects a key holding `undefined`, and a
    // bulk delete without `where` must reach the repository's 400, not that validator's 500.
    const sapSyncStates = await this.getService.main(
      {
        ...(queryStatement?.where && { where: queryStatement.where }),
        ...(queryStatement?.relations && { relations: queryStatement.relations }),
      },
      {
        ...(constraint?.where && { where: constraint.where }),
        ...(constraint?.relations && { relations: constraint.relations }),
      },
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return sapSyncStates;
  }
}
