/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { IamUpdateUsersInput, IamUser } from '@api/graphql.js';
import { iamStripWindowingKeys } from '@app/iam/shared/index.js';
import { IamGetUsersService } from '@app/iam/user/application/get/iam-get-users.service.js';
import { IamUpdateUsersService } from '@app/iam/user/application/update/iam-update-users.service.js';
import { IamUserFieldSchema } from '@app/iam/user/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import {
  IAM_ACCOUNT_SESSION_REVOKER,
  IIamAccountSessionRevoker,
} from '@bridges/iam/account-session/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateUsersHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: IamUpdateUsersService,
    private readonly getService: IamGetUsersService,
    @Inject(IAM_ACCOUNT_SESSION_REVOKER)
    private readonly sessionRevoker: IIamAccountSessionRevoker,
  ) {}

  @EmitEvent('iam.user.updated')
  @ApplySchema({ schema: IamUserFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateUsersInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamUser[]> {
    // A password change ends every session of the matched users' accounts. The users are resolved
    // BEFORE the write, with the same `where` the UPDATE compiles (windowing keys stripped on both
    // channels: an `UPDATE ... WHERE` has no window, so the revoked set must not have one).
    const passwordChangedAccountIds = payload.password
      ? (
          await this.getService.main(
            { where: queryStatement?.where },
            iamStripWindowingKeys(constraint),
            handlerMeta,
          )
        ).map((user) => user.accountId)
      : [];

    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    // Synchronous after the write, not via `iam.user.updated` (fire-and-forget).
    if (passwordChangedAccountIds.length > 0) {
      await this.sessionRevoker.revokeAllForAccounts(passwordChangedAccountIds);
    }

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
