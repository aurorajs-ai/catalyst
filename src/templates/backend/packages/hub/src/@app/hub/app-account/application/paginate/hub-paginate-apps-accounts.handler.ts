/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { HubPaginateAppsAccountsService } from '@app/hub/app-account';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
