/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount, IamUpdateAccountByIdInput } from '@api/graphql';
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service';
import { IamUpdateAccountByIdService } from '@app/iam/account/application/update/iam-update-account-by-id.service';
import { IamAccountFieldSchema } from '@app/iam/account/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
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

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, account);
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
