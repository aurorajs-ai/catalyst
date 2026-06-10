/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount } from '@api/graphql';
import { HubFindAppAccountService } from '@app/hub/app-account';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain';
import { Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
