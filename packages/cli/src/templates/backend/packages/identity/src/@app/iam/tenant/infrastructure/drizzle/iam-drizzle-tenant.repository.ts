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
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  LiteralObject,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';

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
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = iamTenantTable;
    this.queryKey = 'iamTenant';
    this.aggregateName = 'IamTenant';
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: IamCreateTenantInput,
    model: typeof iamTenantTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.accountIds) && aggregate.accountIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection
          .insert(iamTenantAccountTable)
          .values(
            aggregate.accountIds.map((accountId: string) => ({ accountId, tenantId: model.id })),
          );
      } catch (error) {
        console.error('[Error] IamDrizzleTenantRepository:', error);
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: IamUpdateTenantByIdInput,
    model: typeof iamTenantTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.accountIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks = await connection.query.iamTenantAccount.findMany({
          where: { tenantId: { eq: model.id } },
        });
        const existingIds = existingLinks.map((link: LiteralObject) => link.accountId as string);
        const nextIds = aggregate.accountIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection
            .insert(iamTenantAccountTable)
            .values(idsToAdd.map((accountId: string) => ({ accountId, tenantId: model.id })));
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(iamTenantAccountTable)
            .where(
              and(
                eq(iamTenantAccountTable.tenantId, model.id),
                inArray(iamTenantAccountTable.accountId, idsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] IamDrizzleTenantRepository:', error);
      }
    }
  }
}
