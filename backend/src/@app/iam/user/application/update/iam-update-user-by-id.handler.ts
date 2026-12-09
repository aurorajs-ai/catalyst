/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import { IamUpdateUserByIdInput, IamUser } from '@api/graphql.js';
import { IamFindUserByIdService } from '@app/iam/user/application/find/iam-find-user-by-id.service.js';
import { IamUpdateUserByIdService } from '@app/iam/user/application/update/iam-update-user-by-id.service.js';
import { IamUserFieldSchema } from '@app/iam/user/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import {
  IAM_ACCOUNT_SESSION_REVOKER,
  IIamAccountSessionRevoker,
} from '@bridges/iam/account-session/index.js';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateUserByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: IamUpdateUserByIdService,
    private readonly findByIdService: IamFindUserByIdService,
    @Inject(IAM_ACCOUNT_SESSION_REVOKER)
    private readonly sessionRevoker: IIamAccountSessionRevoker,
  ) {}

  @EmitEvent('iam.user.updated')
  @ApplySchema({ schema: IamUserFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateUserByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamUser> {
    const user = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!user) {
      throw new NotFoundException(`IamUser with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, user);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    // A password change ends every session of the account. Synchronous after the write, not via
    // `iam.user.updated` (fire-and-forget): a failed revocation fails the request instead of
    // leaving tokens alive silently.
    if (payload.password) {
      await this.sessionRevoker.revokeAllForAccounts([user.accountId]);
    }

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
