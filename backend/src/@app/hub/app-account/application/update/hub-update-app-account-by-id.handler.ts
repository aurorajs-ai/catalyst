/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount, HubUpdateAppAccountByIdInput } from '@api/graphql';
import { HubFindAppAccountByIdService, HubUpdateAppAccountByIdService } from '@app/hub/app-account';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Obj, QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class HubUpdateAppAccountByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: HubUpdateAppAccountByIdService,
    private readonly findByIdService: HubFindAppAccountByIdService,
  ) {}

  @EmitEvent('hub.appAccount.updated')
  @ApplySchema(HubAppAccountFieldSchema)
  async main(
    payload: HubUpdateAppAccountByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<HubAppAccount> {
    const appAccount = await this.findByIdService.main(
      payload.appId,
      payload.accountId,
      constraint,
      handlerMeta,
    );

    if (!appAccount) {
      throw new NotFoundException(
        `HubAppAccount with appId: ${payload.appId}, accountId: ${payload.accountId}, not found`,
      );
    }

    const dataToUpdate = Obj.diff(payload, appAccount);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        appId: payload.appId,
        accountId: payload.accountId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.appId,
      payload.accountId,
      constraint,
      handlerMeta,
    );
  }
}
