/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import {
  IamCreateTenantInput,
  IamTenant,
  IamUpdateTenantByIdInput,
  IamUpdateTenantsInput,
} from '@api/graphql.js';
// Deep import (NOT the '@app/iam/tenant-account' barrel): that barrel eagerly imports every
// handler in the tenant-account module (including ones that now import IamGetTenantsService,
// itself reached through THIS repository) — entering the barrel from here is a real require()
// cycle back to a module still mid-initialization, which leaves cross-module constructor
// parameters `undefined` at TestingModule/AppModule boot. Same class of issue documented on
// BusinessPartnerPortalIamProvisioningService's imports.
import { iamTenantAccountTable } from '@app/iam/tenant-account/infrastructure/drizzle/iam-drizzle-tenant-account.schema.js';
import { iamTenantTable } from '@app/iam/tenant/infrastructure/drizzle/iam-drizzle-tenant.schema.js';
import {
  AuditingSideEffectEvent,
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  LiteralObject,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, getColumns, inArray } from 'drizzle-orm';

@Injectable()
export class IamDrizzleTenantRepository extends DrizzleCatalystRepository<
  typeof iamTenantTable.$inferSelect,
  IamTenant,
  IamCreateTenantInput,
  IamUpdateTenantByIdInput,
  IamUpdateTenantsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = iamTenantTable;
    this.queryKey = 'iamTenant';
    this.aggregateName = 'IamTenant';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
    this.hasAuditedPivots = true;
  }

  private accountIdsPivotAudit() {
    return {
      aggregateName: 'IamTenantAccount',
      columns: Object.keys(getColumns(iamTenantAccountTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: [],
      },
    };
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: IamCreateTenantInput,
    model: typeof iamTenantTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.accountIds) && aggregate.accountIds.length > 0) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.accountIds.map((accountId: string) => ({
        accountId,
        tenantId: model.id,
      }));
      await connection.insert(iamTenantAccountTable).values(links);
      await this.recordPivotLinks(
        this.accountIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: IamUpdateTenantByIdInput,
    model: typeof iamTenantTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.accountIds)) {
      const connection = this.getConnection(updateByIdOptions);
      const existingLinks = await connection.query.iamTenantAccount.findMany({
        where: { tenantId: { eq: model.id } },
      });
      const existingIds = existingLinks.map((link: LiteralObject) => link.accountId as string);
      const nextIds = aggregate.accountIds as string[];
      const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
      const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

      if (idsToAdd.length > 0) {
        const links = idsToAdd.map((accountId: string) => ({ accountId, tenantId: model.id }));
        await connection.insert(iamTenantAccountTable).values(links);
        await this.recordPivotLinks(
          this.accountIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_CREATED,
          links,
          updateByIdOptions,
        );
      }

      if (idsToRemove.length > 0) {
        const linksToRemove = existingLinks.filter((link: LiteralObject) =>
          idsToRemove.includes(link.accountId as string),
        );
        await connection
          .delete(iamTenantAccountTable)
          .where(
            and(
              eq(iamTenantAccountTable.tenantId, model.id),
              inArray(iamTenantAccountTable.accountId, idsToRemove),
            ),
          );
        await this.recordPivotLinks(
          this.accountIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
  }

  // hook called before delete aggregates — records the links of audited pivots the delete cascades
  async deletingAggregateHook(
    readModels: () => Promise<(typeof iamTenantTable.$inferSelect)[]>,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const accountIdsLinks = await connection.query.iamTenantAccount.findMany({
      where: { tenantId: { in: ids } },
    });
    await this.recordPivotLinks(
      this.accountIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      accountIdsLinks,
      deleteOptions,
    );
  }
}
