/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccount } from '@api/graphql.js';
import { HubGetAppsAccountsService } from '@app/hub/app-account/application/get/hub-get-apps-accounts.service.js';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubGetAppsAccountsHandler {
  constructor(private readonly getService: HubGetAppsAccountsService) {}

  @Format(HubAppAccountFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<HubAppAccount[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
