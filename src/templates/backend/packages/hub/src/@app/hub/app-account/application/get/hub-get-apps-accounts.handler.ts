/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount } from '@api/graphql';
import { HubGetAppsAccountsService } from '@app/hub/app-account';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
