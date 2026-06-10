/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount } from '@api/graphql';
import { HubDeleteAppAccountByIdService, HubFindAppAccountByIdService } from '@app/hub/app-account';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain';
import { EmitEvent, Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
