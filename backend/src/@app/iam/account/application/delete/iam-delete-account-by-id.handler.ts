/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount } from '@api/graphql';
import { IamDeleteAccountByIdService, IamFindAccountByIdService } from '@app/iam/account';
import { IamAccountFieldSchema } from '@app/iam/account/domain';
import { EmitEvent, Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamDeleteAccountByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: IamDeleteAccountByIdService,
    private readonly findByIdService: IamFindAccountByIdService,
  ) {}

  @EmitEvent('iam.account.deleted')
  @Format(IamAccountFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamAccount> {
    const account = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!account) {
      throw new NotFoundException(`IamAccount with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return account;
  }
}
