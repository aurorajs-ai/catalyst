/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role-account.module.yaml
 */
import { IamCreateRoleAccountInput, IamRoleAccount } from '@api/graphql.js';
import { IamCreateRoleAccountService } from '@app/iam/role-account/application/create/iam-create-role-account.service.js';
import { IamFindRoleAccountByIdService } from '@app/iam/role-account/application/find/iam-find-role-account-by-id.service.js';
import { IamRoleAccountFieldSchema } from '@app/iam/role-account/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateRoleAccountHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateRoleAccountService,
    private readonly findByIdService: IamFindRoleAccountByIdService,
  ) {}

  @EmitEvent('iam.roleAccount.created')
  @ApplySchema({ schema: IamRoleAccountFieldSchema, operation: 'create' })
  async main(
    payload: IamCreateRoleAccountInput,
    handlerMeta?: HandlerMeta,
  ): Promise<IamRoleAccount> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.roleId, payload.accountId, {}, handlerMeta);
  }
}
