/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccount, HubCreateAppAccountInput } from '@api/graphql.js';
import { HubDrizzleAppAccountRepository } from '@app/hub/app-account/infrastructure/drizzle/hub-drizzle-app-account.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubCreateAppAccountService {
  constructor(private readonly repository: HubDrizzleAppAccountRepository) {}

  async main(payload: HubCreateAppAccountInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
      finderQueryStatement: (aggregate: HubAppAccount) => ({
        where: {
          appId: { eq: aggregate.appId },
          accountId: { eq: aggregate.accountId },
        },
      }),
    });
  }
}
