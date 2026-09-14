/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount, IamCreateAccountInput } from '@api/graphql';
import { IamCreateAccountService } from '@app/iam/account/application/create/iam-create-account.service';
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service';
import { IamAccountFieldSchema } from '@app/iam/account/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateAccountHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateAccountService,
    private readonly findByIdService: IamFindAccountByIdService,
  ) {}

  @EmitEvent('iam.account.created')
  @ApplySchema(IamAccountFieldSchema)
  async main(payload: IamCreateAccountInput, handlerMeta?: HandlerMeta): Promise<IamAccount> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
