/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount } from '@api/graphql';
import { HubDrizzleAppAccountRepository } from '@app/hub/app-account/infrastructure/drizzle/hub-drizzle-app-account.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubFindAppAccountService {
  constructor(private readonly repository: HubDrizzleAppAccountRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<HubAppAccount> {
    const appAccount = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return appAccount;
  }
}
