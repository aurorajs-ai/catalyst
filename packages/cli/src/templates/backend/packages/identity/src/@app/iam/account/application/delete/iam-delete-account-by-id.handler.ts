/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamDeleteAccountByIdService } from '@app/iam/account/application/delete/iam-delete-account-by-id.service.js';
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { IamGetRolesService } from '@app/iam/role/index.js';
import {
  iamAssertManagedRecordWritable,
  iamAssertSudoTargetDeletable,
  iamStripWindowingKeys,
} from '@app/iam/shared/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamDeleteAccountByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: IamDeleteAccountByIdService,
    private readonly findByIdService: IamFindAccountByIdService,
    private readonly getRolesService: IamGetRolesService,
  ) {}

  /**
   * @rule BR-IAM-ACCOUNT-014 — a record managed by another module refuses this delete with a 409.
   * @rule BR-IAM-ACCOUNT-018 — an account holding SUDO can only be deleted by a caller holding SUDO.
   * @rule BR-IAM-ACCOUNT-024 — an account with a user is not deleted until its user is deleted.
   */
  @EmitEvent('iam.account.deleted')
  @Format(IamAccountFieldSchema)
  async main(
    id: string,
    currentAccount: IamAccount | undefined,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamAccount> {
    // The guard's own lookup must never let a client-supplied `constraint.aggregation` (or
    // limit/offset/order) route this find to the core engine's aggregate-only SELECT — that
    // row carries no `managedBy`, which would let iamAssertManagedRecordWritable below treat a
    // managed record as unmanaged (T-201 CRITICAL). `where`/`relations` stay — they are the
    // caller's legitimate scope. `roles` and `user` are added on top: the SUDO and has-user guards below need them.
    const guardConstraint = iamStripWindowingKeys(constraint);
    const account = await this.findByIdService.main(
      id,
      { ...guardConstraint, relations: { ...guardConstraint?.relations, roles: true, user: true } },
      handlerMeta,
    );

    if (!account) {
      throw new NotFoundException(`IamAccount with id: ${id}, not found`);
    }

    // A record managed by another module (T-201) refuses this write with a 409.
    iamAssertManagedRecordWritable(account, handlerMeta);

    await iamAssertSudoTargetDeletable(account, currentAccount, (query) =>
      this.getRolesService.main(query, undefined, handlerMeta),
    );

    // The FK iam_user.account_id has no cascade: the user is deleted first, on purpose. Read in the
    // same transaction as every write below, so a refusal leaves everything intact.
    if (account.user) {
      throw new ConflictException({
        statusCode: 409,
        message: 'The account still has a user. Delete the user first.',
        translation: 'iam.error.accountHasUser',
      });
    }

    await this.deleteByIdService.main(id, guardConstraint, handlerMeta);

    return account;
  }
}
