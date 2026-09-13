/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount } from '@api/graphql';
import { HubDeleteAppsAccountsService } from '@app/hub/app-account/application/delete/hub-delete-apps-accounts.service';
import { HubGetAppsAccountsService } from '@app/hub/app-account/application/get/hub-get-apps-accounts.service';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class HubDeleteAppsAccountsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: HubDeleteAppsAccountsService,
    private readonly getService: HubGetAppsAccountsService,
  ) {}

  @EmitEvent('hub.appAccount.deleted')
  @Format(HubAppAccountFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<HubAppAccount[]> {
    const appsAccounts = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return appsAccounts;
  }
}
