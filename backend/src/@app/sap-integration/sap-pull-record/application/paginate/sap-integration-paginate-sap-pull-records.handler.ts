/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { SapIntegrationPaginateSapPullRecordsService } from '@app/sap-integration/sap-pull-record/application/paginate/sap-integration-paginate-sap-pull-records.service.js';
import { SapIntegrationSapPullRecordFieldSchema } from '@app/sap-integration/sap-pull-record/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationPaginateSapPullRecordsHandler {
  constructor(private readonly paginateService: SapIntegrationPaginateSapPullRecordsService) {}

  @Format(SapIntegrationSapPullRecordFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
