/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamAccount, IamCreateTenantAccountInput } from '@api/graphql.js';
import { IamPermissions, iamResolveAccountTenants } from '@app/iam/shared/index.js';
import { IamCreateTenantsAccountsService } from '@app/iam/tenant-account/application/create/iam-create-tenants-accounts.service.js';
import { IamTenantAccountFieldSchema } from '@app/iam/tenant-account/domain/index.js';
import { IamGetTenantsService } from '@app/iam/tenant/index.js';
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
  @ApplySchema({ schema: IamTenantAccountFieldSchema, operation: 'create' })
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
      // Resolved ONCE over the union of the batch's tenant ids — `iamResolveAccountTenants`
      // rebuilds its parent→children index from the whole tenant list on every call, so calling
      // it per item rebuilt that index once per batch item for no behavioural gain: the union
      // subtree is contained in callerTenants exactly when every individual item's subtree is.
      const allTenants = uniqueTenantIds.length > 0 ? await this.getTenantsService.main() : [];
      const subtreeIds = iamResolveAccountTenants(uniqueTenantIds, allTenants, true);
      const hasOutOfScopeItem = !Arr.contained(subtreeIds, callerTenants);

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
