/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { SapIntegrationPaginateSapEventLogsService } from '@app/sap-integration/sap-event-log/application/paginate/sap-integration-paginate-sap-event-logs.service.js';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationPaginateSapEventLogsHandler {
  constructor(private readonly paginateService: SapIntegrationPaginateSapEventLogsService) {}

  @Format(SapIntegrationSapEventLogFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
