/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccount, HubUpdateAppAccountByIdInput } from '@api/graphql.js';
import { HubFindAppAccountByIdService } from '@app/hub/app-account/application/find/hub-find-app-account-by-id.service.js';
import { HubUpdateAppAccountByIdService } from '@app/hub/app-account/application/update/hub-update-app-account-by-id.service.js';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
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
  @ApplySchema({ schema: HubAppAccountFieldSchema, operation: 'update' })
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

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, appAccount);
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
