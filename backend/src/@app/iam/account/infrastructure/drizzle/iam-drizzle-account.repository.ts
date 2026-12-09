/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import {
  IamAccount,
  IamCreateAccountInput,
  IamUpdateAccountByIdInput,
  IamUpdateAccountsInput,
} from '@api/graphql.js';
import { iamAccountTable } from '@app/iam/account/infrastructure/drizzle/iam-drizzle-account.schema.js';
import { iamRoleAccountTable } from '@app/iam/role-account/infrastructure/drizzle/iam-drizzle-role-account.schema.js';
import { iamTenantAccountTable } from '@app/iam/tenant-account/infrastructure/drizzle/iam-drizzle-tenant-account.schema.js';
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
export class IamDrizzleAccountRepository extends DrizzleCatalystRepository<
  typeof iamAccountTable.$inferSelect,
  IamAccount,
  IamCreateAccountInput,
  IamUpdateAccountByIdInput,
  IamUpdateAccountsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = iamAccountTable;
    this.queryKey = 'iamAccount';
    this.aggregateName = 'IamAccount';
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: IamCreateAccountInput,
    model: typeof iamAccountTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.roleIds) && aggregate.roleIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection
          .insert(iamRoleAccountTable)
          .values(aggregate.roleIds.map((roleId: string) => ({ roleId, accountId: model.id })));
      } catch (error) {
        console.error('[Error] IamDrizzleAccountRepository:', error);
      }
    }
    if (Array.isArray(aggregate?.tenantIds) && aggregate.tenantIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection
          .insert(iamTenantAccountTable)
          .values(
            aggregate.tenantIds.map((tenantId: string) => ({ tenantId, accountId: model.id })),
          );
      } catch (error) {
        console.error('[Error] IamDrizzleAccountRepository:', error);
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: IamUpdateAccountByIdInput,
    model: typeof iamAccountTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.roleIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks = await connection.query.iamRoleAccount.findMany({
          where: { accountId: { eq: model.id } },
        });
        const existingIds = existingLinks.map((link: LiteralObject) => link.roleId as string);
        const nextIds = aggregate.roleIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection
            .insert(iamRoleAccountTable)
            .values(idsToAdd.map((roleId: string) => ({ roleId, accountId: model.id })));
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(iamRoleAccountTable)
            .where(
              and(
                eq(iamRoleAccountTable.accountId, model.id),
                inArray(iamRoleAccountTable.roleId, idsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] IamDrizzleAccountRepository:', error);
      }
    }
    if (Array.isArray(aggregate?.tenantIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks = await connection.query.iamTenantAccount.findMany({
          where: { accountId: { eq: model.id } },
        });
        const existingIds = existingLinks.map((link: LiteralObject) => link.tenantId as string);
        const nextIds = aggregate.tenantIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection
            .insert(iamTenantAccountTable)
            .values(idsToAdd.map((tenantId: string) => ({ tenantId, accountId: model.id })));
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(iamTenantAccountTable)
            .where(
              and(
                eq(iamTenantAccountTable.accountId, model.id),
                inArray(iamTenantAccountTable.tenantId, idsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] IamDrizzleAccountRepository:', error);
      }
    }
  }
}
