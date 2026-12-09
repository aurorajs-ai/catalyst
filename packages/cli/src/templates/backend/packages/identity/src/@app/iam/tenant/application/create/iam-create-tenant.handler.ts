/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { IamAccount, IamCreateTenantInput, IamTenant } from '@api/graphql.js';
import {
  iamCallerManagedBy,
  IamPermissions,
  iamResolveAccountTenants,
} from '@app/iam/shared/index.js';
import { IamCreateTenantService } from '@app/iam/tenant/application/create/iam-create-tenant.service.js';
import { IamFindTenantByIdService } from '@app/iam/tenant/application/find/iam-find-tenant-by-id.service.js';
import { IamGetTenantsService } from '@app/iam/tenant/application/get/iam-get-tenants.service.js';
import { IamCreateTenantPayload } from '@app/iam/tenant/application/iam-tenant.payload-types.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { ApplySchema, Arr, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateTenantHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateTenantService,
    private readonly findByIdService: IamFindTenantByIdService,
    private readonly getTenantsService: IamGetTenantsService,
  ) {}

  /**
   * @rule BR-IAM-TENANT-002 — managedBy is written from meta.managedBy (or null), never from the client.
   */
  @EmitEvent('iam.tenant.created')
  @ApplySchema({ schema: IamTenantFieldSchema, operation: 'create' })
  async main(
    payload: IamCreateTenantInput,
    currentAccount?: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenant> {
    // #region orphan-adoption integrity guard
    // Deleting a tenant does not touch its children's parentId (no FK on iam_tenant.parent_id —
    // see iam-delete-tenant-by-id.handler.ts). Recreating a tenant with the SAME id as a deleted
    // one would silently adopt those orphaned children: the account loader rebuilds dTenants from
    // the live parentId links at token issuance, so every account expanding the new parent gains
    // them.
    //
    // A flat, unconditional rejection also blocks two LEGITIMATE cases: creating a child before
    // its parent (legal today — no FK enforces ordering), and recreating a tenant that was
    // deleted while its children survived. So this is a SCOPE decision, not a blanket ban: a
    // caller who already holds the whole would-be-adopted subtree is reorganising a hierarchy it
    // owns, and may proceed. SUDO is exempt. With NO caller account at all (the BPP tenant-writer
    // path calls this handler that way) there is nobody to hold the subtree, so it stays a flat
    // reject — never a silent adoption.
    const orphanedChildren = await this.getTenantsService.main({
      where: { parentId: { eq: payload.id } },
    });

    if (orphanedChildren.length > 0) {
      const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
      const isSudo = callerPermissions.includes(IamPermissions.SUDO);

      if (!isSudo) {
        const callerTenants = (currentAccount?.dTenants as string[]) ?? [];

        // The whole tenant table is needed to walk each orphaned child's own descendants —
        // holding the child alone is not enough; the caller must hold everything the recreated
        // parent would adopt, subtree included.
        const allTenants = currentAccount ? await this.getTenantsService.main() : [];
        const adoptedSubtree = iamResolveAccountTenants(
          orphanedChildren.map((child) => child.id),
          allTenants,
          true,
        );

        if (!currentAccount || !Arr.contained(adoptedSubtree, callerTenants)) {
          throw new ConflictException({
            statusCode: 409,
            message: `Tenant id ${payload.id} is already referenced as the parent of an existing tenant`,
            translation: 'iam.error.tenantIdReusedAsParent',
            placeholders: { id: payload.id },
          });
        }
      }
    }
    // #endregion

    // #region tenant-scope escalation guard
    // Rule 1 (create side): the tenant does not exist yet, so the caller must hold its PARENT.
    // A root tenant (no parent) may only receive accountIds from a SUDO caller — mirrors
    // iam-update-account-by-id.handler.ts's shape.
    if (Array.isArray(payload.accountIds) && payload.accountIds.length > 0) {
      const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
      const isSudo = callerPermissions.includes(IamPermissions.SUDO);

      if (!isSudo) {
        const callerTenants = (currentAccount?.dTenants as string[]) ?? [];
        const holdsParent = Boolean(payload.parentId) && callerTenants.includes(payload.parentId);

        if (!holdsParent) {
          throw new ConflictException({
            statusCode: 401,
            message: 'Insufficient permissions to assign accounts to this tenant',
            translation: 'iam.error.insufficientTenantScope',
          });
        }
      }
    }
    // #endregion

    // managedBy is set ONLY from the in-process caller's declared identity (design D5) —
    // the public IamCreateTenantInput type does not declare it, so it is assigned on the
    // internal IamCreateTenantPayload, the same mechanism as dApplicationCodes/dPermissions/
    // dTenants on the account side.
    const enrichedPayload: IamCreateTenantPayload = {
      ...payload,
      managedBy: iamCallerManagedBy(handlerMeta) ?? null,
    };

    await this.createService.main(enrichedPayload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
