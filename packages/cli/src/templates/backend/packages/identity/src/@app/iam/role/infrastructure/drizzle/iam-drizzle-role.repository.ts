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
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = iamRoleTable;
    this.queryKey = 'iamRole';
    this.aggregateName = 'IamRole';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
    this.hasAuditedPivots = true;
  }

  private permissionIdsPivotAudit() {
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

  private accountIdsPivotAudit() {
    return {
      aggregateName: 'IamRoleAccount',
      columns: Object.keys(getColumns(iamRoleAccountTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: [],
      },
    };
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: IamCreateRoleInput,
    model: typeof iamRoleTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.permissionIds) && aggregate.permissionIds.length > 0) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.permissionIds.map((permissionId: string) => ({
        permissionId,
        roleId: model.id,
      }));
      await connection.insert(iamPermissionRoleTable).values(links);
      await this.recordPivotLinks(
        this.permissionIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
    if (Array.isArray(aggregate?.accountIds) && aggregate.accountIds.length > 0) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.accountIds.map((accountId: string) => ({
        accountId,
        roleId: model.id,
      }));
      await connection.insert(iamRoleAccountTable).values(links);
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
    aggregate: IamUpdateRoleByIdInput,
    model: typeof iamRoleTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.permissionIds)) {
      const connection = this.getConnection(updateByIdOptions);
      const existingLinks = await connection.query.iamPermissionRole.findMany({
        where: { roleId: { eq: model.id } },
      });
      const existingIds = existingLinks.map((link: LiteralObject) => link.permissionId as string);
      const nextIds = aggregate.permissionIds as string[];
      const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
      const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

      if (idsToAdd.length > 0) {
        const links = idsToAdd.map((permissionId: string) => ({
          permissionId,
          roleId: model.id,
        }));
        await connection.insert(iamPermissionRoleTable).values(links);
        await this.recordPivotLinks(
          this.permissionIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_CREATED,
          links,
          updateByIdOptions,
        );
      }

      if (idsToRemove.length > 0) {
        const linksToRemove = existingLinks.filter((link: LiteralObject) =>
          idsToRemove.includes(link.permissionId as string),
        );
        await connection
          .delete(iamPermissionRoleTable)
          .where(
            and(
              eq(iamPermissionRoleTable.roleId, model.id),
              inArray(iamPermissionRoleTable.permissionId, idsToRemove),
            ),
          );
        await this.recordPivotLinks(
          this.permissionIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
    if (Array.isArray(aggregate?.accountIds)) {
      const connection = this.getConnection(updateByIdOptions);
      const existingLinks = await connection.query.iamRoleAccount.findMany({
        where: { roleId: { eq: model.id } },
      });
      const existingIds = existingLinks.map((link: LiteralObject) => link.accountId as string);
      const nextIds = aggregate.accountIds as string[];
      const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
      const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

      if (idsToAdd.length > 0) {
        const links = idsToAdd.map((accountId: string) => ({ accountId, roleId: model.id }));
        await connection.insert(iamRoleAccountTable).values(links);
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
          .delete(iamRoleAccountTable)
          .where(
            and(
              eq(iamRoleAccountTable.roleId, model.id),
              inArray(iamRoleAccountTable.accountId, idsToRemove),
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
    readModels: () => Promise<(typeof iamRoleTable.$inferSelect)[]>,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const permissionIdsLinks = await connection.query.iamPermissionRole.findMany({
      where: { roleId: { in: ids } },
    });
    await this.recordPivotLinks(
      this.permissionIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      permissionIdsLinks,
      deleteOptions,
    );
    const accountIdsLinks = await connection.query.iamRoleAccount.findMany({
      where: { roleId: { in: ids } },
    });
    await this.recordPivotLinks(
      this.accountIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      accountIdsLinks,
      deleteOptions,
    );
  }
}
