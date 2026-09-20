/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamAccount, IamTenantAccount, IamUpdateTenantAccountByIdInput } from '@api/graphql.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { IamFindTenantAccountByIdService } from '@app/iam/tenant-account/application/find/iam-find-tenant-account-by-id.service.js';
import { IamUpdateTenantAccountByIdService } from '@app/iam/tenant-account/application/update/iam-update-tenant-account-by-id.service.js';
import { IamTenantAccountFieldSchema } from '@app/iam/tenant-account/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateTenantAccountByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: IamUpdateTenantAccountByIdService,
    private readonly findByIdService: IamFindTenantAccountByIdService,
  ) {}

  @EmitEvent('iam.tenantAccount.updated')
  @ApplySchema({ schema: IamTenantAccountFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateTenantAccountByIdInput,
    currentAccount?: IamAccount,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenantAccount> {
    const tenantAccount = await this.findByIdService.main(
      payload.tenantId,
      payload.accountId,
      constraint,
      handlerMeta,
    );

    if (!tenantAccount) {
      throw new NotFoundException(
        `IamTenantAccount with tenantId: ${payload.tenantId}, accountId: ${payload.accountId}, not found`,
      );
    }

    // #region tenant-scope escalation guard
    // `tenantId` is part of the composite key used to LOCATE the row (see findByIdService call
    // above) — there is no way for this update to actually retarget a row at a DIFFERENT tenant
    // than the one it already belongs to, so "old" and "new" tenant are always the same value
    // here. Rule 3 ("holding both the old and the new tenant") therefore collapses to a single
    // check against payload.tenantId, mirroring the create-side guard.
    const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
    const callerTenants = (currentAccount?.dTenants as string[]) ?? [];
    const isSudo = callerPermissions.includes(IamPermissions.SUDO);

    if (!isSudo && !callerTenants.includes(payload.tenantId)) {
      throw new ConflictException({
        statusCode: 401,
        message: 'Insufficient permissions to update this tenant membership',
        translation: 'iam.error.insufficientTenantScope',
      });
    }
    // #endregion

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, tenantAccount);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        tenantId: payload.tenantId,
        accountId: payload.accountId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.tenantId,
      payload.accountId,
      constraint,
      handlerMeta,
    );
  }
}
