/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { HubPaginateAppsAccountsService } from '@app/hub/app-account/application/paginate/hub-paginate-apps-accounts.service.js';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubPaginateAppsAccountsHandler {
  constructor(private readonly paginateService: HubPaginateAppsAccountsService) {}

  @Format(HubAppAccountFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
