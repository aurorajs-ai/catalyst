/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubCreateAppAccountInput } from '@api/graphql.js';
import { HubCreateAppsAccountsService } from '@app/hub/app-account/application/create/hub-create-apps-accounts.service.js';
import { HubAppAccountFieldSchema } from '@app/hub/app-account/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class HubCreateAppsAccountsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: HubCreateAppsAccountsService,
  ) {}

  @EmitEvent('hub.appAccount.created', { returnInputPayload: true })
  @ApplySchema({ schema: HubAppAccountFieldSchema, operation: 'create' })
  async main(payload: HubCreateAppAccountInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
