/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount } from '@api/graphql';
import { HubFindAppAccountByIdService } from '@app/hub/app-account/application/find/hub-find-app-account-by-id.service';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class HubFindAppAccountByIdHandler {
  constructor(private readonly findByIdService: HubFindAppAccountByIdService) {}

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

    return appAccount;
  }
}
