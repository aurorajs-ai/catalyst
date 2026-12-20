/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { SapIntegrationSapPullSource } from '@api/graphql.js';
import { SapIntegrationDeleteSapPullSourcesService } from '@app/sap-integration/sap-pull-source/application/delete/sap-integration-delete-sap-pull-sources.service.js';
import { SapIntegrationGetSapPullSourcesService } from '@app/sap-integration/sap-pull-source/application/get/sap-integration-get-sap-pull-sources.service.js';
import { SapIntegrationSapPullSourceFieldSchema } from '@app/sap-integration/sap-pull-source/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationDeleteSapPullSourcesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: SapIntegrationDeleteSapPullSourcesService,
    private readonly getService: SapIntegrationGetSapPullSourcesService,
  ) {}

  @EmitEvent('sapIntegration.sapPullSource.deleted')
  @Format(SapIntegrationSapPullSourceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullSource[]> {
    // The DELETE removes every row matching `where` and ignores `limit`, `offset`, `order` and
    // `aggregation`: the rows returned and emitted must be those same rows. The read keeps `where`
    // and `relations` only (`relations` loads children and never removes a parent row), and sets
    // each only when present: the Query DSL validator rejects a key holding `undefined`, and a
    // bulk delete without `where` must reach the repository's 400, not that validator's 500.
    const sapPullSources = await this.getService.main(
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

    return sapPullSources;
  }
}
