/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { SapIntegrationPaginateSapPullSourcesService } from '@app/sap-integration/sap-pull-source/application/paginate/sap-integration-paginate-sap-pull-sources.service.js';
import { SapIntegrationSapPullSourceFieldSchema } from '@app/sap-integration/sap-pull-source/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationPaginateSapPullSourcesHandler {
  constructor(private readonly paginateService: SapIntegrationPaginateSapPullSourcesService) {}

  @Format(SapIntegrationSapPullSourceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
