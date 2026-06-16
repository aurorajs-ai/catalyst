/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubUpdateAppAccountByIdInput } from '@api/graphql';
import { HubSequelizeAppAccountRepository } from '@app/hub/app-account';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class HubUpdateAppAccountByIdService {
  constructor(private readonly repository: HubSequelizeAppAccountRepository) {}

  async main(
    payload: HubUpdateAppAccountByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    // update by composite PK (appId + accountId) — this pivot has NO `id` column.
    // Without findArguments, SequelizeCatalystRepository defaults to { id: aggregate.id }
    // which resolves to { id: undefined } → Sequelize throws "WHERE parameter 'id' has
    // invalid 'undefined' value". Always pass the composite key explicitly.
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
