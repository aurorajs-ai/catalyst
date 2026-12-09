/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import {
  SapIntegrationSapPullSource,
  SapIntegrationUpdateSapPullSourcesInput,
} from '@api/graphql.js';
import { SapIntegrationGetSapPullSourcesService } from '@app/sap-integration/sap-pull-source/application/get/sap-integration-get-sap-pull-sources.service.js';
import { SapIntegrationUpdateSapPullSourcesService } from '@app/sap-integration/sap-pull-source/application/update/sap-integration-update-sap-pull-sources.service.js';
import { SapIntegrationSapPullSourceFieldSchema } from '@app/sap-integration/sap-pull-source/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpdateSapPullSourcesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: SapIntegrationUpdateSapPullSourcesService,
    private readonly getService: SapIntegrationGetSapPullSourcesService,
  ) {}

  @EmitEvent('sapIntegration.sapPullSource.updated')
  @ApplySchema({ schema: SapIntegrationSapPullSourceFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapPullSourcesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullSource[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
