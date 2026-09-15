/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamAccount, IamCreateTenantInput, IamTenant } from '@api/graphql';
import { IamCreateTenantService } from '@app/iam/tenant/application/create/iam-create-tenant.service';
import { IamFindTenantByIdService } from '@app/iam/tenant/application/find/iam-find-tenant-by-id.service';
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
  ) {}

  @EmitEvent('iam.tenant.created')
  @ApplySchema(IamTenantFieldSchema)
  async main(
    payload: IamCreateTenantInput,
    currentAccount?: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenant> {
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
