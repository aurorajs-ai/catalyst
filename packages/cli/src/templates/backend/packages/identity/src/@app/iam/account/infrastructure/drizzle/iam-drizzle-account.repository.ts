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
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = iamAccountTable;
    this.queryKey = 'iamAccount';
    this.aggregateName = 'IamAccount';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
    this.hasAuditedPivots = true;
  }

  private roleIdsPivotAudit() {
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

  private tenantIdsPivotAudit() {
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
    aggregate: IamCreateAccountInput,
    model: typeof iamAccountTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.roleIds) && aggregate.roleIds.length > 0) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.roleIds.map((roleId: string) => ({ roleId, accountId: model.id }));
      await connection.insert(iamRoleAccountTable).values(links);
      await this.recordPivotLinks(
        this.roleIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
    if (Array.isArray(aggregate?.tenantIds) && aggregate.tenantIds.length > 0) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.tenantIds.map((tenantId: string) => ({
        tenantId,
        accountId: model.id,
      }));
      await connection.insert(iamTenantAccountTable).values(links);
      await this.recordPivotLinks(
        this.tenantIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: IamUpdateAccountByIdInput,
    model: typeof iamAccountTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.roleIds)) {
      const connection = this.getConnection(updateByIdOptions);
      const existingLinks = await connection.query.iamRoleAccount.findMany({
        where: { accountId: { eq: model.id } },
      });
      const existingIds = existingLinks.map((link: LiteralObject) => link.roleId as string);
      const nextIds = aggregate.roleIds as string[];
      const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
      const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

      if (idsToAdd.length > 0) {
        const links = idsToAdd.map((roleId: string) => ({ roleId, accountId: model.id }));
        await connection.insert(iamRoleAccountTable).values(links);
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
          .delete(iamRoleAccountTable)
          .where(
            and(
              eq(iamRoleAccountTable.accountId, model.id),
              inArray(iamRoleAccountTable.roleId, idsToRemove),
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
    if (Array.isArray(aggregate?.tenantIds)) {
      const connection = this.getConnection(updateByIdOptions);
      const existingLinks = await connection.query.iamTenantAccount.findMany({
        where: { accountId: { eq: model.id } },
      });
      const existingIds = existingLinks.map((link: LiteralObject) => link.tenantId as string);
      const nextIds = aggregate.tenantIds as string[];
      const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
      const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

      if (idsToAdd.length > 0) {
        const links = idsToAdd.map((tenantId: string) => ({ tenantId, accountId: model.id }));
        await connection.insert(iamTenantAccountTable).values(links);
        await this.recordPivotLinks(
          this.tenantIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_CREATED,
          links,
          updateByIdOptions,
        );
      }

      if (idsToRemove.length > 0) {
        const linksToRemove = existingLinks.filter((link: LiteralObject) =>
          idsToRemove.includes(link.tenantId as string),
        );
        await connection
          .delete(iamTenantAccountTable)
          .where(
            and(
              eq(iamTenantAccountTable.accountId, model.id),
              inArray(iamTenantAccountTable.tenantId, idsToRemove),
            ),
          );
        await this.recordPivotLinks(
          this.tenantIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
  }

  // hook called before delete aggregates — records the links of audited pivots the delete cascades
  async deletingAggregateHook(
    readModels: () => Promise<(typeof iamAccountTable.$inferSelect)[]>,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const roleIdsLinks = await connection.query.iamRoleAccount.findMany({
      where: { accountId: { in: ids } },
    });
    await this.recordPivotLinks(
      this.roleIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      roleIdsLinks,
      deleteOptions,
    );
    const tenantIdsLinks = await connection.query.iamTenantAccount.findMany({
      where: { accountId: { in: ids } },
    });
    await this.recordPivotLinks(
      this.tenantIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      tenantIdsLinks,
      deleteOptions,
    );
  }
}
