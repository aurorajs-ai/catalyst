/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount } from '@api/graphql';
import { HubSequelizeAppAccountRepository } from '@app/hub/app-account';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubGetAppsAccountsService {
  constructor(private readonly repository: HubSequelizeAppAccountRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<HubAppAccount[]> {
    return await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
