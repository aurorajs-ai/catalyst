/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount, IamUpdateAccountByIdInput } from '@api/graphql';
import { IamFindAccountByIdService, IamUpdateAccountByIdService } from '@app/iam/account';
import { IamAccountFieldSchema } from '@app/iam/account/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Obj, QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateAccountByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: IamUpdateAccountByIdService,
    private readonly findByIdService: IamFindAccountByIdService,
  ) {}

  @EmitEvent('iam.account.updated')
  @ApplySchema(IamAccountFieldSchema)
  async main(
    payload: IamUpdateAccountByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamAccount> {
    const account = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!account) {
      throw new NotFoundException(`IamAccount with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diff(payload, account);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
