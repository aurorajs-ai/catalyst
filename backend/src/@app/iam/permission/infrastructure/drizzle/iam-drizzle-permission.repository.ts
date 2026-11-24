/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import {
  IamCreatePermissionInput,
  IamPermission,
  IamUpdatePermissionByIdInput,
  IamUpdatePermissionsInput,
} from '@api/graphql.js';
import { iamPermissionRoleTable } from '@app/iam/permission-role/infrastructure/drizzle/iam-drizzle-permission-role.schema.js';
import { iamPermissionTable } from '@app/iam/permission/infrastructure/drizzle/iam-drizzle-permission.schema.js';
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
export class IamDrizzlePermissionRepository extends DrizzleCatalystRepository<
  typeof iamPermissionTable.$inferSelect,
  IamPermission,
  IamCreatePermissionInput,
  IamUpdatePermissionByIdInput,
  IamUpdatePermissionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = iamPermissionTable;
    this.queryKey = 'iamPermission';
    this.aggregateName = 'IamPermission';
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: IamCreatePermissionInput,
    model: typeof iamPermissionTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.roleIds) && aggregate.roleIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection
          .insert(iamPermissionRoleTable)
          .values(aggregate.roleIds.map((roleId: string) => ({ roleId, permissionId: model.id })));
      } catch (error) {
        console.error('[Error] IamDrizzlePermissionRepository:', error);
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: IamUpdatePermissionByIdInput,
    model: typeof iamPermissionTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.roleIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks = await connection.query.iamPermissionRole.findMany({
          where: { permissionId: { eq: model.id } },
        });
        const existingIds = existingLinks.map((link: LiteralObject) => link.roleId as string);
        const nextIds = aggregate.roleIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection
            .insert(iamPermissionRoleTable)
            .values(idsToAdd.map((roleId: string) => ({ roleId, permissionId: model.id })));
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(iamPermissionRoleTable)
            .where(
              and(
                eq(iamPermissionRoleTable.permissionId, model.id),
                inArray(iamPermissionRoleTable.roleId, idsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] IamDrizzlePermissionRepository:', error);
      }
    }
  }
}
