/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubDrizzleAppAccountRepository } from '@app/hub/app-account/infrastructure/drizzle/hub-drizzle-app-account.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubDeleteAppAccountByIdService {
  constructor(private readonly repository: HubDrizzleAppAccountRepository) {}

  async main(
    appId: string,
    accountId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const appAccount = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        appId: appId,
        accountId: accountId,
      },
    });

    await this.repository.deleteById(undefined, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
      findArguments: {
        appId: appAccount.appId,
        accountId: appAccount.accountId,
      },
    });
  }
}
