/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { SapIntegrationSapPullSource } from '@api/graphql.js';
import { SapIntegrationGetSapPullSourcesService } from '@app/sap-integration/sap-pull-source/application/get/sap-integration-get-sap-pull-sources.service.js';
import { SapIntegrationSapPullSourceFieldSchema } from '@app/sap-integration/sap-pull-source/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationGetSapPullSourcesHandler {
  constructor(private readonly getService: SapIntegrationGetSapPullSourcesService) {}

  @Format(SapIntegrationSapPullSourceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullSource[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
