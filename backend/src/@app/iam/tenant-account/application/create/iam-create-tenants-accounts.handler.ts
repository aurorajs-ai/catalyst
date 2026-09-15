/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamAccount, IamCreateTenantAccountInput } from '@api/graphql';
// Deep import (NOT the '@app/iam/tenant' barrel): see the identical comment on
// iam-create-tenant-account.handler.ts — the barrel re-enters this module through
// IamDrizzleTenantRepository's own imports.
import { IamGetTenantsService } from '@app/iam/tenant/application/get/iam-get-tenants.service';
import { IamCreateTenantsAccountsService } from '@app/iam/tenant-account/application/create/iam-create-tenants-accounts.service';
import { IamTenantAccountFieldSchema } from '@app/iam/tenant-account/domain';
import { IamPermissions, iamResolveAccountTenants } from '@app/iam/shared';
import { ApplySchema, Arr, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateTenantsAccountsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateTenantsAccountsService,
    private readonly getTenantsService: IamGetTenantsService,
  ) {}

  @EmitEvent('iam.tenantAccount.created', { returnInputPayload: true })
  @ApplySchema(IamTenantAccountFieldSchema)
  async main(
    payload: IamCreateTenantAccountInput[],
    currentAccount?: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // #region tenant-scope escalation guard (bulk)
    // Unlike bulk tenant create, this INSERTs directly into iam_tenant_account (the pivot table
    // itself) — no aggregate hook indirection to drop the write. Left unguarded, this endpoint
    // would trivially bypass the single-row create guard above. Fail the WHOLE batch (nothing
    // persisted) when any item targets a tenant outside caller scope.
    const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
    if (!callerPermissions.includes(IamPermissions.SUDO)) {
      const callerTenants = (currentAccount?.dTenants as string[]) ?? [];
      const uniqueTenantIds = [...new Set(payload.map((item) => item.tenantId))];
      // Same reasoning as the single-row guard: holding T is not enough, the caller must hold
      // T's entire subtree, or a flagged account gains T's descendants at its next login.
      const allTenants = uniqueTenantIds.length > 0 ? await this.getTenantsService.main() : [];
      const hasOutOfScopeItem = uniqueTenantIds.some((tenantId) => {
        const subtreeIds = iamResolveAccountTenants([tenantId], allTenants, true);
        return !Arr.contained(subtreeIds, callerTenants);
      });

      if (hasOutOfScopeItem) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to assign accounts to one or more of these tenants',
          translation: 'iam.error.insufficientTenantScope',
        });
      }
    }
    // #endregion

    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
