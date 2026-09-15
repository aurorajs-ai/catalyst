/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamAccount, IamCreateTenantAccountInput, IamTenantAccount } from '@api/graphql';
// Deep import (NOT the '@app/iam/tenant' barrel): that barrel re-exports
// IamDrizzleTenantRepository, which imports iamTenantAccountTable FROM '@app/iam/tenant-account'
// — entering the barrel from here is the same self-referencing cycle documented on
// BusinessPartnerPortalIamProvisioningService's imports (freezes this dependency `undefined` at
// TestingModule / real AppModule boot).
import { IamGetTenantsService } from '@app/iam/tenant/application/get/iam-get-tenants.service';
import { IamCreateTenantAccountService } from '@app/iam/tenant-account/application/create/iam-create-tenant-account.service';
import { IamFindTenantAccountByIdService } from '@app/iam/tenant-account/application/find/iam-find-tenant-account-by-id.service';
import { IamTenantAccountFieldSchema } from '@app/iam/tenant-account/domain';
import { IamPermissions, iamResolveAccountTenants } from '@app/iam/shared';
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
  @ApplySchema(IamTenantAccountFieldSchema)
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
      // `hasAddChildTenants` is true (iam-account-loader.adapter.ts:117-137) — holding T alone
      // is not enough, or a flagged account added here gains T's descendants at its next login
      // even though the caller never held them. See iam-update-tenant-by-id.handler.ts's guard
      // for the full reasoning.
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
