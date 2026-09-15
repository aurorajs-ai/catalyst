/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamCreateTenantInput } from '@api/graphql';
import { IamCreateTenantsService } from '@app/iam/tenant/application/create/iam-create-tenants.service';
import { IamGetTenantsService } from '@app/iam/tenant/application/get/iam-get-tenants.service';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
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
  @ApplySchema(IamTenantFieldSchema)
  async main(payload: IamCreateTenantInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    // #region orphan-adoption integrity guard (bulk)
    // Same invariant as the single-row create guard — see iam-create-tenant.handler.ts. Checked
    // as one query against the whole incoming id set; any match fails the WHOLE batch, mirroring
    // the bulk tenant-account guard's "nothing persisted" shape.
    const incomingIds = payload.map((item) => item.id).filter((id): id is string => Boolean(id));
    const orphanedChildren =
      incomingIds.length > 0
        ? await this.getTenantsService.main({ where: { parentId: { in: incomingIds } } })
        : [];

    if (orphanedChildren.length > 0) {
      const reusedIds = [...new Set(orphanedChildren.map((child) => child.parentId))].join(', ');
      throw new ConflictException({
        statusCode: 409,
        message: `Tenant id(s) ${reusedIds} are already referenced as the parent of an existing tenant`,
        translation: 'iam.error.tenantIdReusedAsParent',
        placeholders: { id: reusedIds },
      });
    }
    // #endregion

    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
