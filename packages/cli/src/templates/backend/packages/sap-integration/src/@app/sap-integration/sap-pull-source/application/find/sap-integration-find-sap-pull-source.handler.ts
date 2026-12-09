/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { SapIntegrationSapPullSource } from '@api/graphql.js';
import { SapIntegrationFindSapPullSourceService } from '@app/sap-integration/sap-pull-source/application/find/sap-integration-find-sap-pull-source.service.js';
import { SapIntegrationSapPullSourceFieldSchema } from '@app/sap-integration/sap-pull-source/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class SapIntegrationFindSapPullSourceHandler {
  constructor(private readonly findService: SapIntegrationFindSapPullSourceService) {}

  @Format(SapIntegrationSapPullSourceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullSource> {
    const sapPullSource = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!sapPullSource) {
      throw new NotFoundException(`SapIntegrationSapPullSource not found`);
    }

    return sapPullSource;
  }
}
