/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamDeleteAccountByIdService } from '@app/iam/account/application/delete/iam-delete-account-by-id.service.js';
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { iamAssertManagedRecordWritable } from '@app/iam/shared/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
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

    // A record managed by another module (T-201) refuses this write with a 409.
    iamAssertManagedRecordWritable(account, handlerMeta);

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return account;
  }
}
