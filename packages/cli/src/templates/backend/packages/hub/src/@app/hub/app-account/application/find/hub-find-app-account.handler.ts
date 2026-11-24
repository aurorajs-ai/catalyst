/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccount } from '@api/graphql.js';
import { HubFindAppAccountService } from '@app/hub/app-account/application/find/hub-find-app-account.service.js';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class HubFindAppAccountHandler {
  constructor(private readonly findService: HubFindAppAccountService) {}

  @Format(HubAppAccountFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<HubAppAccount> {
    const appAccount = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!appAccount) {
      throw new NotFoundException(`HubAppAccount not found`);
    }

    return appAccount;
  }
}
