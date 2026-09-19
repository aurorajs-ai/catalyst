/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamAccount, IamCreateTenantAccountInput, IamTenantAccount } from '@api/graphql.js';
import { IamPermissions, iamResolveAccountTenants } from '@app/iam/shared/index.js';
import { IamGetTenantsService } from '@app/iam/tenant/index.js';
import { IamCreateTenantAccountService } from '@app/iam/tenant-account/application/create/iam-create-tenant-account.service.js';
import { IamFindTenantAccountByIdService } from '@app/iam/tenant-account/application/find/iam-find-tenant-account-by-id.service.js';
import { IamTenantAccountFieldSchema } from '@app/iam/tenant-account/domain/index.js';
import { ApplySchema, Arr, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateTenantAccountHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateTenantAccountService,
    private readonly findByIdService: IamFindTenantAccountByIdService,
    private readonly getTenantsService: IamGetTenantsService,
  ) {}

  @EmitEvent('iam.tenantAccount.created')
  @ApplySchema({ schema: IamTenantAccountFieldSchema, operation: 'create' })
  async main(
    payload: IamCreateTenantAccountInput,
    currentAccount?: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenantAccount> {
    // #region tenant-scope escalation guard
    // Creating a membership row is a WRITE from the tenant-account CRUD side of the same pivot
    // the account create/update handlers already guard from the account side. Mirrors that
    // guard's shape.
    const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
    const callerTenants = (currentAccount?.dTenants as string[]) ?? [];
    const isSudo = callerPermissions.includes(IamPermissions.SUDO);

    if (!isSudo) {
      // The account loader expands `dTenants` to the whole subtree of every held tenant when
      // `hasAddChildTenants` is true (see iam-account-loader.adapter.ts) — holding T alone is
      // not enough, or a flagged account added here gains T's descendants at its next login even
      // though the caller never held them. See iam-update-tenant-by-id.handler.ts's guard for the
      // full reasoning.
      const allTenants = await this.getTenantsService.main();
      const subtreeIds = iamResolveAccountTenants([payload.tenantId], allTenants, true);

      if (!Arr.contained(subtreeIds, callerTenants)) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to assign accounts to this tenant',
          translation: 'iam.error.insufficientTenantScope',
        });
      }
    }
    // #endregion

    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.tenantId, payload.accountId, {}, handlerMeta);
  }
}
