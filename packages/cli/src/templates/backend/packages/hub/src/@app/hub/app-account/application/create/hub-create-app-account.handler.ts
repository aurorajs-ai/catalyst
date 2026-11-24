/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccount, HubCreateAppAccountInput } from '@api/graphql.js';
import { HubCreateAppAccountService } from '@app/hub/app-account/application/create/hub-create-app-account.service.js';
import { HubFindAppAccountByIdService } from '@app/hub/app-account/application/find/hub-find-app-account-by-id.service.js';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class HubCreateAppAccountHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: HubCreateAppAccountService,
    private readonly findByIdService: HubFindAppAccountByIdService,
  ) {}

  @EmitEvent('hub.appAccount.created')
  @ApplySchema({ schema: HubAppAccountFieldSchema, operation: 'create' })
  async main(payload: HubCreateAppAccountInput, handlerMeta?: HandlerMeta): Promise<HubAppAccount> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.appId, payload.accountId, {}, handlerMeta);
  }
}
