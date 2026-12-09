/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount, IamRole } from '@api/graphql.js';
import { IamDeleteAccountByIdService } from '@app/iam/account/application/delete/iam-delete-account-by-id.service.js';
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { IamGetRolesService } from '@app/iam/role/index.js';
import {
  iamAssertManagedRecordWritable,
  iamCreatePermissionsFromRoles,
  IamPermissions,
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
    // caller's legitimate scope. `roles` is added on top: the SUDO guard below needs them.
    const guardConstraint = iamStripWindowingKeys(constraint);
    const account = await this.findByIdService.main(
      id,
      { ...guardConstraint, relations: { ...guardConstraint?.relations, roles: true } },
      handlerMeta,
    );

    if (!account) {
      throw new NotFoundException(`IamAccount with id: ${id}, not found`);
    }

    // A record managed by another module (T-201) refuses this write with a 409.
    iamAssertManagedRecordWritable(account, handlerMeta);

    // An undefined caller (system code) counts as non-SUDO: it can never delete a SUDO account.
    // SUDO is read from the target's LIVE roles, not its `dPermissions` snapshot: editing a role
    // never recomputes the snapshot of its accounts, and the roles are what the next token grants.
    const targetRoleIds = (account.roles ?? [])
      .filter((role): role is IamRole => role !== null && role !== undefined)
      .map((role) => role.id);
    const targetRoles =
      targetRoleIds.length > 0
        ? await this.getRolesService.main(
            {
              where: { id: { in: targetRoleIds } },
              relations: { permissions: true },
            } satisfies QueryStatement,
            undefined,
            handlerMeta,
          )
        : [];
    const targetIsSudo = iamCreatePermissionsFromRoles(targetRoles).all.includes(
      IamPermissions.SUDO,
    );
    const callerIsSudo = (currentAccount?.dPermissions as { all?: string[] })?.all?.includes(
      IamPermissions.SUDO,
    );
    if (targetIsSudo && !callerIsSudo) {
      throw new ConflictException({
        statusCode: 401,
        message: 'Insufficient permissions to delete an account that holds SUDO',
        translation: 'iam.error.insufficientPermissions',
      });
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return account;
  }
}
