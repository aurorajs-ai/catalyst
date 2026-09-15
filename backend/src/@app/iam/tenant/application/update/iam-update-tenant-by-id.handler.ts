/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamAccount, IamTenant, IamUpdateTenantByIdInput } from '@api/graphql';
import { IamFindTenantByIdService } from '@app/iam/tenant/application/find/iam-find-tenant-by-id.service';
import { IamUpdateTenantByIdService } from '@app/iam/tenant/application/update/iam-update-tenant-by-id.service';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain';
import { IamPermissions } from '@app/iam/shared';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateTenantByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: IamUpdateTenantByIdService,
    private readonly findByIdService: IamFindTenantByIdService,
  ) {}

  @EmitEvent('iam.tenant.updated')
  @ApplySchema(IamTenantFieldSchema)
  async main(
    payload: IamUpdateTenantByIdInput,
    currentAccount?: IamAccount,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenant> {
    const tenant = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!tenant) {
      throw new NotFoundException(`IamTenant with id: ${payload.id}, not found`);
    }

    // #region tenant-scope escalation guard
    // `dTenants` is the authorization boundary (see iam-account-loader.adapter.ts). Writing the
    // tenant-account pivot or re-parenting a tenant from THIS side previously had no scope check —
    // membership/hierarchy writes from the account side already had one (see
    // iam-update-account-by-id.handler.ts). Mirrors that guard's shape.
    const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
    const callerTenants = (currentAccount?.dTenants as string[]) ?? [];
    const isSudo = callerPermissions.includes(IamPermissions.SUDO);

    // Rule 1 — writing accountIds requires holding THIS tenant (the container being written to,
    // not each individual account's own scope).
    if (!isSudo && Array.isArray(payload.accountIds) && payload.accountIds.length > 0) {
      if (!callerTenants.includes(payload.id)) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to assign accounts to this tenant',
          translation: 'iam.error.insufficientTenantScope',
        });
      }
    }

    // Rule 2 — re-parenting requires holding BOTH the tenant being moved and the new parent.
    // A move to no parent (root) is treated like tenant CREATE with no parent: SUDO-only.
    if (!isSudo && payload.parentId !== undefined && payload.parentId !== tenant.parentId) {
      const holdsTenant = callerTenants.includes(payload.id);
      const holdsNewParent = Boolean(payload.parentId) && callerTenants.includes(payload.parentId);

      if (!holdsTenant || !holdsNewParent) {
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
    // cliter/harness-rules/persistence-integrity.md.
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
