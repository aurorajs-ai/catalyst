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
    const sapPullSources = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return sapPullSources;
  }
}
