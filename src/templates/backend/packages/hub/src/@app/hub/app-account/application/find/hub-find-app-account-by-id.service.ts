/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount } from '@api/graphql';
import { HubSequelizeAppAccountRepository } from '@app/hub/app-account';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubFindAppAccountByIdService {
  constructor(private readonly repository: HubSequelizeAppAccountRepository) {}

  async main(
    appId: string,
    accountId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<HubAppAccount> {
    return await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        appId: appId,
        accountId: accountId,
      },
    });
  }
}
