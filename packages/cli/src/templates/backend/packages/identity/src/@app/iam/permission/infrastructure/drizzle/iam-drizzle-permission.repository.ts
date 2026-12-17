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
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = iamPermissionTable;
    this.queryKey = 'iamPermission';
    this.aggregateName = 'IamPermission';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
    this.hasAuditedPivots = true;
  }

  private roleIdsPivotAudit() {
    return {
      aggregateName: 'IamPermissionRole',
      columns: Object.keys(getColumns(iamPermissionRoleTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: [],
      },
    };
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: IamCreatePermissionInput,
    model: typeof iamPermissionTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.roleIds) && aggregate.roleIds.length > 0) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.roleIds.map((roleId: string) => ({
        roleId,
        permissionId: model.id,
      }));
      await connection.insert(iamPermissionRoleTable).values(links);
      await this.recordPivotLinks(
        this.roleIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: IamUpdatePermissionByIdInput,
    model: typeof iamPermissionTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.roleIds)) {
      const connection = this.getConnection(updateByIdOptions);
      const existingLinks = await connection.query.iamPermissionRole.findMany({
        where: { permissionId: { eq: model.id } },
      });
      const existingIds = existingLinks.map((link: LiteralObject) => link.roleId as string);
      const nextIds = aggregate.roleIds as string[];
      const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
      const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

      if (idsToAdd.length > 0) {
        const links = idsToAdd.map((roleId: string) => ({ roleId, permissionId: model.id }));
        await connection.insert(iamPermissionRoleTable).values(links);
        await this.recordPivotLinks(
          this.roleIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_CREATED,
          links,
          updateByIdOptions,
        );
      }

      if (idsToRemove.length > 0) {
        const linksToRemove = existingLinks.filter((link: LiteralObject) =>
          idsToRemove.includes(link.roleId as string),
        );
        await connection
          .delete(iamPermissionRoleTable)
          .where(
            and(
              eq(iamPermissionRoleTable.permissionId, model.id),
              inArray(iamPermissionRoleTable.roleId, idsToRemove),
            ),
          );
        await this.recordPivotLinks(
          this.roleIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
  }

  // hook called before delete aggregates — records the links of audited pivots the delete cascades
  async deletingAggregateHook(
    readModels: () => Promise<(typeof iamPermissionTable.$inferSelect)[]>,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const roleIdsLinks = await connection.query.iamPermissionRole.findMany({
      where: { permissionId: { in: ids } },
    });
    await this.recordPivotLinks(
      this.roleIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      roleIdsLinks,
      deleteOptions,
    );
  }
}
