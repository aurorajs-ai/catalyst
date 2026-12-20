/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import { IamAccount, IamUser } from '@api/graphql.js';
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service.js';
import { IamGetRolesService } from '@app/iam/role/index.js';
import {
  iamAssertManagedRecordWritable,
  iamAssertSudoTargetDeletable,
  iamStripWindowingKeys,
} from '@app/iam/shared/index.js';
import { IamDeleteUserByIdService } from '@app/iam/user/application/delete/iam-delete-user-by-id.service.js';
import { IamFindUserByIdService } from '@app/iam/user/application/find/iam-find-user-by-id.service.js';
import { IamUserFieldSchema } from '@app/iam/user/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import {
  IAM_ACCOUNT_SESSION_REVOKER,
  IIamAccountSessionRevoker,
} from '@bridges/iam/account-session/index.js';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamDeleteUserByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: IamDeleteUserByIdService,
    private readonly findByIdService: IamFindUserByIdService,
    private readonly findAccountByIdService: IamFindAccountByIdService,
    private readonly getRolesService: IamGetRolesService,
    @Inject(IAM_ACCOUNT_SESSION_REVOKER)
    private readonly sessionRevoker: IIamAccountSessionRevoker,
  ) {}

  /**
   * Deleting the user never touches its account: an account without a user is a valid state.
   *
   * @rule BR-IAM-ACCOUNT-014 — a user whose account is managed by another module refuses this delete with a 409.
   * @rule BR-IAM-ACCOUNT-018 — the user of an account holding SUDO can only be deleted by a caller holding SUDO.
   * @rule BR-IAM-ACCOUNT-016 — the sessions of the account are revoked once the user is gone.
   */
  @EmitEvent('iam.user.deleted')
  @Format(IamUserFieldSchema)
  async main(
    id: string,
    currentAccount: IamAccount | undefined,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamUser> {
    // A client `constraint.aggregation` (or limit/offset/order) would route this find to the
    // aggregate-only SELECT, whose row carries no `accountId`: the guards below would then read
    // the wrong account (T-201 CRITICAL). `where`/`relations` stay: they are the caller's scope.
    const guardConstraint = iamStripWindowingKeys(constraint);
    const user = await this.findByIdService.main(id, guardConstraint, handlerMeta);

    if (!user) {
      throw new NotFoundException(`IamUser with id: ${id}, not found`);
    }

    // The protections belong to the ACCOUNT the user logs into, read in the caller's transaction.
    const account = await this.findAccountByIdService.main(
      user.accountId,
      { relations: { roles: true } } satisfies QueryStatement,
      handlerMeta,
    );

    iamAssertManagedRecordWritable(account, handlerMeta);
    await iamAssertSudoTargetDeletable(account, currentAccount, (query) =>
      this.getRolesService.main(query, undefined, handlerMeta),
    );

    // The same stripped constraint: the delete service reads the row again, and that read must not
    // be steerable by `aggregation` either.
    await this.deleteByIdService.main(id, guardConstraint, handlerMeta);

    // Synchronous after the write: a failed revocation fails the request instead of leaving
    // tokens alive silently.
    await this.sessionRevoker.revokeAllForAccounts([user.accountId]);

    return user;
  }
}
