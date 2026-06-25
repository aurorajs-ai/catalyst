/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount, HubCreateAppAccountInput } from '@api/graphql';
import { HubSequelizeAppAccountRepository } from '@app/hub/app-account';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubCreateAppAccountService {
  constructor(private readonly repository: HubSequelizeAppAccountRepository) {}

  async main(payload: HubCreateAppAccountInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
      finderQueryStatement: (aggregate: HubAppAccount) => ({
        where: {
          appId: aggregate.appId,
          accountId: aggregate.accountId,
        },
      }),
    });
  }
}
