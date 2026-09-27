/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamAccount, IamTenant, IamUpdateTenantsInput } from '@api/graphql.js';
import {
  iamForeignManagedWhere,
  IamPermissions,
  iamStripWindowingKeys,
} from '@app/iam/shared/index.js';
import { IamGetTenantsService } from '@app/iam/tenant/application/get/iam-get-tenants.service.js';
import { IamUpdateTenantsService } from '@app/iam/tenant/application/update/iam-update-tenants.service.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateTenantsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: IamUpdateTenantsService,
    private readonly getService: IamGetTenantsService,
  ) {}

  /**
   * @rule BR-IAM-TENANT-001 — a bulk update whose filter matches a foreign-managed record refuses as a whole.
   */
  @EmitEvent('iam.tenant.updated')
  @ApplySchema({ schema: IamTenantFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateTenantsInput,
    currentAccount?: IamAccount,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenant[]> {
    // #region managed record guard (T-201 design D4) — runs BEFORE any other read or write
    // `iam/tenant` has no count service (`count` is in `excludedOperations`), so the verdict IS
    // this bounded (limit: 1) read — the caller's own filter AND the foreign-managed predicate,
    // with the caller constraint's windowing keys stripped so pagination cannot hide an offender.
    const managedOffenderWhere = queryStatement?.where
      ? { and: [queryStatement.where, iamForeignManagedWhere(handlerMeta)] }
      : iamForeignManagedWhere(handlerMeta);

    const [managedOffender] = await this.getService.main(
      { where: managedOffenderWhere, limit: 1 },
      iamStripWindowingKeys(constraint),
      handlerMeta,
    );

    if (managedOffender) {
      throw new ConflictException({
        message: `Record ${managedOffender.id} is managed by "${managedOffender.managedBy}" and can only be updated or deleted by that module`,
        translation: 'iam.error.managedRecordLockedBulk',
        placeholders: { id: managedOffender.id, managedBy: managedOffender.managedBy },
      });
    }
    // #endregion

    // #region tenant-scope escalation guard (bulk)
    // Bulk update writes `parentId` (a real column) to EVERY row matched by `queryStatement` in
    // one SET clause, with no way to verify per-row scope without a pre-fetch. Rather than
    // widen the single-row "hold tenant + new parent" check across an arbitrary match set,
    // this rejects the key outright for non-SUDO callers — `accountIds` needs no equivalent
    // reject: it is not a column on iam_tenant, so Drizzle's SET clause silently drops it
    // already (no aggregate hook runs a bulk `update()`), it never reaches the pivot.
    if (payload.parentId !== undefined) {
      const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
      if (!callerPermissions.includes(IamPermissions.SUDO)) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to bulk re-parent tenants',
          translation: 'iam.error.insufficientTenantScope',
        });
      }
    }
    // #endregion

    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
