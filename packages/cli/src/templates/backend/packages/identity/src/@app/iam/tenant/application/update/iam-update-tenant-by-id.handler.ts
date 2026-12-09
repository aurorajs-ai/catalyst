/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { IamAccount, IamTenant, IamUpdateTenantByIdInput } from '@api/graphql.js';
import {
  iamAssertManagedRecordWritable,
  IamPermissions,
  iamResolveAccountTenants,
  iamStripWindowingKeys,
} from '@app/iam/shared/index.js';
import { IamFindTenantByIdService } from '@app/iam/tenant/application/find/iam-find-tenant-by-id.service.js';
import { IamGetTenantsService } from '@app/iam/tenant/application/get/iam-get-tenants.service.js';
import { IamUpdateTenantByIdService } from '@app/iam/tenant/application/update/iam-update-tenant-by-id.service.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import {
  ApplySchema,
  Arr,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateTenantByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: IamUpdateTenantByIdService,
    private readonly findByIdService: IamFindTenantByIdService,
    private readonly getTenantsService: IamGetTenantsService,
  ) {}

  /**
   * @rule BR-IAM-TENANT-002 — a record managed by another module refuses this write with a 409.
   */
  @EmitEvent('iam.tenant.updated')
  @ApplySchema({ schema: IamTenantFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateTenantByIdInput,
    currentAccount?: IamAccount,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenant> {
    // The guard's own lookup must never let a client-supplied `constraint.aggregation` (or
    // limit/offset/order) route this find to the core engine's aggregate-only SELECT — that
    // row carries no `managedBy`, which would let iamAssertManagedRecordWritable below treat a
    // managed record as unmanaged (T-201 CRITICAL). `where`/`relations` stay — they are the
    // caller's legitimate scope. The re-fetch at the end of this method builds the RESPONSE, not
    // the guard's decision, so it keeps the original `constraint` untouched.
    const tenant = await this.findByIdService.main(
      payload.id,
      iamStripWindowingKeys(constraint),
      handlerMeta,
    );

    if (!tenant) {
      throw new NotFoundException(`IamTenant with id: ${payload.id}, not found`);
    }

    // A record managed by another module (T-201) refuses this write with a 409 — checked
    // before every other guard, so a managed record never reaches them.
    iamAssertManagedRecordWritable(tenant, handlerMeta);

    // #region tenant-scope escalation guard
    // `dTenants` is the authorization boundary (see iam-account-loader.adapter.ts). Writing the
    // tenant-account pivot or re-parenting a tenant from THIS side needs the same scope check
    // membership/hierarchy writes from the account side already carry (see
    // iam-update-account-by-id.handler.ts). Mirrors that guard's shape.
    const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
    const callerTenants = (currentAccount?.dTenants as string[]) ?? [];
    const isSudo = callerPermissions.includes(IamPermissions.SUDO);

    // The account loader rebuilds `dTenants` from the LIVE hierarchy at every token issuance,
    // expanding to every descendant of a held tenant when `hasAddChildTenants` is true (see
    // iam-account-loader.adapter.ts). Checking only "does the caller hold T" is not enough: a
    // caller holding T but not T's child F could add a flagged account to T (or re-parent T under
    // a held parent), and that account would gain F at its next login even though the caller
    // never held F. Require the caller to hold T's ENTIRE subtree — resolved the same way the
    // loader itself resolves it — not just T. Fetched lazily and cached: only paid for when a
    // guarded field is actually present, and at most once per request even when both rules below
    // fire.
    let tenantSubtreeIds: string[] | undefined;
    const resolveTenantSubtree = async (): Promise<string[]> => {
      if (!tenantSubtreeIds) {
        const allTenants = await this.getTenantsService.main();
        tenantSubtreeIds = iamResolveAccountTenants([payload.id], allTenants, true);
      }
      return tenantSubtreeIds;
    };

    // Rule 1 — writing accountIds (including an EMPTY list, which the repository's
    // updatedByIdAggregateHook treats as "remove every existing membership link" — not guarding
    // it would let a caller wipe a foreign tenant's memberships) requires holding T's whole
    // subtree.
    if (!isSudo && Array.isArray(payload.accountIds)) {
      const subtreeIds = await resolveTenantSubtree();
      if (!Arr.contained(subtreeIds, callerTenants)) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to assign accounts to this tenant',
          translation: 'iam.error.insufficientTenantScope',
        });
      }
    }

    // Rule 2 — re-parenting requires holding BOTH T's whole subtree (it moves with T) and the
    // new parent. A move to no parent (root) is treated like tenant CREATE with no parent:
    // SUDO-only.
    if (!isSudo && payload.parentId !== undefined && payload.parentId !== tenant.parentId) {
      const holdsNewParent = Boolean(payload.parentId) && callerTenants.includes(payload.parentId);
      const subtreeIds = await resolveTenantSubtree();
      const holdsSubtree = Arr.contained(subtreeIds, callerTenants);

      if (!holdsSubtree || !holdsNewParent) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to move this tenant to the requested parent',
          translation: 'iam.error.insufficientTenantScope',
        });
      }
    }
    // #endregion

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, tenant);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
