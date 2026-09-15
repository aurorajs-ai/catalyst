/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamAccount, IamCreateTenantInput, IamTenant } from '@api/graphql';
import { IamCreateTenantService } from '@app/iam/tenant/application/create/iam-create-tenant.service';
import { IamFindTenantByIdService } from '@app/iam/tenant/application/find/iam-find-tenant-by-id.service';
import { IamGetTenantsService } from '@app/iam/tenant/application/get/iam-get-tenants.service';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain';
import { IamPermissions } from '@app/iam/shared';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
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

  @EmitEvent('iam.tenant.created')
  @ApplySchema(IamTenantFieldSchema)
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
    // them. Runs unconditionally — no SUDO exemption, no dependency on currentAccount or
    // accountIds — because this is a data-integrity invariant, not a caller-scope check, and the
    // BPP tenant-writer path calls this handler with no currentAccount at all.
    const orphanedChildren = await this.getTenantsService.main({
      where: { parentId: { eq: payload.id } },
    });

    if (orphanedChildren.length > 0) {
      throw new ConflictException({
        statusCode: 409,
        message: `Tenant id ${payload.id} is already referenced as the parent of an existing tenant`,
        translation: 'iam.error.tenantIdReusedAsParent',
        placeholders: { id: payload.id },
      });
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

    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
