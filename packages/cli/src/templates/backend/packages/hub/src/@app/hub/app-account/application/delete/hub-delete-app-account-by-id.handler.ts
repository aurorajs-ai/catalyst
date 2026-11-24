/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccount } from '@api/graphql.js';
import { HubDeleteAppAccountByIdService } from '@app/hub/app-account/application/delete/hub-delete-app-account-by-id.service.js';
import { HubFindAppAccountByIdService } from '@app/hub/app-account/application/find/hub-find-app-account-by-id.service.js';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class HubDeleteAppAccountByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: HubDeleteAppAccountByIdService,
    private readonly findByIdService: HubFindAppAccountByIdService,
  ) {}

  @EmitEvent('hub.appAccount.deleted')
  @Format(HubAppAccountFieldSchema)
  async main(
    appId: string,
    accountId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<HubAppAccount> {
    const appAccount = await this.findByIdService.main(appId, accountId, constraint, handlerMeta);

    if (!appAccount) {
      throw new NotFoundException(
        `HubAppAccount with appId: ${appId}, accountId: ${accountId}, not found`,
      );
    }

    await this.deleteByIdService.main(appId, accountId, constraint, handlerMeta);

    return appAccount;
  }
}
