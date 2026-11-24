/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubUpdateAppAccountByIdInput } from '@api/graphql.js';
import { HubDrizzleAppAccountRepository } from '@app/hub/app-account/infrastructure/drizzle/hub-drizzle-app-account.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubUpdateAppAccountByIdService {
  constructor(private readonly repository: HubDrizzleAppAccountRepository) {}

  async main(
    payload: HubUpdateAppAccountByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    // update by composite PK (appId + accountId) — this pivot has NO `id` column.
    // Without findArguments, DrizzleCatalystRepository defaults to { id: aggregate.id }
    // which resolves to { id: undefined } → invalid WHERE. Always pass the composite
    // key explicitly (same contract as the Sequelize incumbent).
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
      findArguments: {
        appId: payload.appId,
        accountId: payload.accountId,
      },
    });
  }
}
