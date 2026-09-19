/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamAccount, IamCreateTenantInput } from '@api/graphql.js';
import { IamPermissions, iamResolveAccountTenants } from '@app/iam/shared/index.js';
import { IamCreateTenantsService } from '@app/iam/tenant/application/create/iam-create-tenants.service.js';
import { IamGetTenantsService } from '@app/iam/tenant/application/get/iam-get-tenants.service.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { ApplySchema, Arr, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateTenantsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateTenantsService,
    private readonly getTenantsService: IamGetTenantsService,
  ) {}

  @EmitEvent('iam.tenant.created', { returnInputPayload: true })
  @ApplySchema({ schema: IamTenantFieldSchema, operation: 'create' })
  async main(
    payload: IamCreateTenantInput[],
    currentAccount?: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // #region orphan-adoption integrity guard (bulk)
    // Same scope decision as the single-row create guard — see iam-create-tenant.handler.ts.
    // Checked as one query against the whole incoming id set; any match rejects the WHOLE batch
    // unless the caller holds every adopted subtree, mirroring the bulk tenant-account guard's
    // "nothing persisted" shape.
    const incomingIds = payload.map((item) => item.id).filter((id): id is string => Boolean(id));
    const orphanedChildren =
      incomingIds.length > 0
        ? await this.getTenantsService.main({ where: { parentId: { in: incomingIds } } })
        : [];

    if (orphanedChildren.length > 0) {
      const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
      const isSudo = callerPermissions.includes(IamPermissions.SUDO);

      if (!isSudo) {
        const callerTenants = (currentAccount?.dTenants as string[]) ?? [];
        const allTenants = currentAccount ? await this.getTenantsService.main() : [];
        const adoptedSubtree = iamResolveAccountTenants(
          orphanedChildren.map((child) => child.id),
          allTenants,
          true,
        );

        if (!currentAccount || !Arr.contained(adoptedSubtree, callerTenants)) {
          const reusedIds = [...new Set(orphanedChildren.map((child) => child.parentId))].join(
            ', ',
          );
          throw new ConflictException({
            statusCode: 409,
            message: `Tenant id(s) ${reusedIds} are already referenced as the parent of an existing tenant`,
            translation: 'iam.error.tenantIdReusedAsParent',
            placeholders: { id: reusedIds },
          });
        }
      }
    }
    // #endregion

    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
