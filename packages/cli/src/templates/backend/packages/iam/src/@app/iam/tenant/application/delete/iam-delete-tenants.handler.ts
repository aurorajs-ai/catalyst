/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamTenant } from '@api/graphql.js';
import { iamForeignManagedWhere, iamStripWindowingKeys } from '@app/iam/shared/index.js';
import { IamDeleteTenantsService } from '@app/iam/tenant/application/delete/iam-delete-tenants.service.js';
import { IamGetTenantsService } from '@app/iam/tenant/application/get/iam-get-tenants.service.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamDeleteTenantsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: IamDeleteTenantsService,
    private readonly getService: IamGetTenantsService,
  ) {}

  /**
   * @rule BR-IAM-TENANT-001 — a bulk delete whose filter matches a foreign-managed record refuses as a whole.
   */
  @EmitEvent('iam.tenant.deleted')
  @Format(IamTenantFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamTenant[]> {
    // #region managed record guard (T-201 design D4) — runs BEFORE any other read or write
    // `iam/tenant` has no count service, so the verdict IS this bounded (limit: 1) read — the
    // caller's own filter AND the foreign-managed predicate, with the caller constraint's
    // windowing keys stripped so pagination cannot hide an offender.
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

    const tenants = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return tenants;
  }
}
