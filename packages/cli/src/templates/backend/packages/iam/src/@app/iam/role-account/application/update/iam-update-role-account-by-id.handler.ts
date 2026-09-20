/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { IamRoleAccount, IamUpdateRoleAccountByIdInput } from '@api/graphql.js';
import { IamFindRoleAccountByIdService } from '@app/iam/role-account/application/find/iam-find-role-account-by-id.service.js';
import { IamUpdateRoleAccountByIdService } from '@app/iam/role-account/application/update/iam-update-role-account-by-id.service.js';
import { IamRoleAccountFieldSchema } from '@app/iam/role-account/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateRoleAccountByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: IamUpdateRoleAccountByIdService,
    private readonly findByIdService: IamFindRoleAccountByIdService,
  ) {}

  @EmitEvent('iam.roleAccount.updated')
  @ApplySchema({ schema: IamRoleAccountFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateRoleAccountByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamRoleAccount> {
    const roleAccount = await this.findByIdService.main(
      payload.roleId,
      payload.accountId,
      constraint,
      handlerMeta,
    );

    if (!roleAccount) {
      throw new NotFoundException(
        `IamRoleAccount with roleId: ${payload.roleId}, accountId: ${payload.accountId}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, roleAccount);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        roleId: payload.roleId,
        accountId: payload.accountId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.roleId,
      payload.accountId,
      constraint,
      handlerMeta,
    );
  }
}
