/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import {
  IamCreateRoleInput,
  IamRole,
  IamUpdateRoleByIdInput,
  IamUpdateRolesInput,
} from '@api/graphql.js';
import { iamPermissionRoleTable } from '@app/iam/permission-role/infrastructure/drizzle/iam-drizzle-permission-role.schema.js';
import { iamRoleAccountTable } from '@app/iam/role-account/infrastructure/drizzle/iam-drizzle-role-account.schema.js';
import { iamRoleTable } from '@app/iam/role/infrastructure/drizzle/iam-drizzle-role.schema.js';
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
export class IamDrizzleRoleRepository extends DrizzleCatalystRepository<
  typeof iamRoleTable.$inferSelect,
  IamRole,
  IamCreateRoleInput,
  IamUpdateRoleByIdInput,
  IamUpdateRolesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = iamRoleTable;
    this.queryKey = 'iamRole';
    this.aggregateName = 'IamRole';
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: IamCreateRoleInput,
    model: typeof iamRoleTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.permissionIds) && aggregate.permissionIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection
          .insert(iamPermissionRoleTable)
          .values(
            aggregate.permissionIds.map((permissionId: string) => ({
              permissionId,
              roleId: model.id,
            })),
          );
      } catch (error) {
        console.error('[Error] IamDrizzleRoleRepository:', error);
      }
    }
    if (Array.isArray(aggregate?.accountIds) && aggregate.accountIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection
          .insert(iamRoleAccountTable)
          .values(
            aggregate.accountIds.map((accountId: string) => ({ accountId, roleId: model.id })),
          );
      } catch (error) {
        console.error('[Error] IamDrizzleRoleRepository:', error);
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: IamUpdateRoleByIdInput,
    model: typeof iamRoleTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.permissionIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks = await connection.query.iamPermissionRole.findMany({
          where: { roleId: { eq: model.id } },
        });
        const existingIds = existingLinks.map((link: LiteralObject) => link.permissionId as string);
        const nextIds = aggregate.permissionIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection
            .insert(iamPermissionRoleTable)
            .values(idsToAdd.map((permissionId: string) => ({ permissionId, roleId: model.id })));
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(iamPermissionRoleTable)
            .where(
              and(
                eq(iamPermissionRoleTable.roleId, model.id),
                inArray(iamPermissionRoleTable.permissionId, idsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] IamDrizzleRoleRepository:', error);
      }
    }
    if (Array.isArray(aggregate?.accountIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks = await connection.query.iamRoleAccount.findMany({
          where: { roleId: { eq: model.id } },
        });
        const existingIds = existingLinks.map((link: LiteralObject) => link.accountId as string);
        const nextIds = aggregate.accountIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection
            .insert(iamRoleAccountTable)
            .values(idsToAdd.map((accountId: string) => ({ accountId, roleId: model.id })));
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(iamRoleAccountTable)
            .where(
              and(
                eq(iamRoleAccountTable.roleId, model.id),
                inArray(iamRoleAccountTable.accountId, idsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] IamDrizzleRoleRepository:', error);
      }
    }
  }
}
