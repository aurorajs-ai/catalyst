/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccount } from '@api/graphql.js';
import { HubFindAppAccountByIdService } from '@app/hub/app-account/application/find/hub-find-app-account-by-id.service.js';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain/index.js';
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
