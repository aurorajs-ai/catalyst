/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { SapIntegrationPaginateSapSyncErrorsService } from '@app/sap-integration/sap-sync-error/application/paginate/sap-integration-paginate-sap-sync-errors.service.js';
import { SapIntegrationSapSyncErrorFieldSchema } from '@app/sap-integration/sap-sync-error/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationPaginateSapSyncErrorsHandler {
  constructor(private readonly paginateService: SapIntegrationPaginateSapSyncErrorsService) {}

  @Format(SapIntegrationSapSyncErrorFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
