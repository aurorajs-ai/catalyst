/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/client.module.yaml
 */
import {
  OAuthClient,
  OAuthCreateClientInput,
  OAuthUpdateClientByIdInput,
  OAuthUpdateClientsInput,
} from '@api/graphql.js';
import { oAuthApplicationClientTable } from '@app/o-auth/application-client/infrastructure/drizzle/o-auth-drizzle-application-client.schema.js';
import { oAuthClientTable } from '@app/o-auth/client/infrastructure/drizzle/o-auth-drizzle-client.schema.js';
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
export class OAuthDrizzleClientRepository extends DrizzleCatalystRepository<
  typeof oAuthClientTable.$inferSelect,
  OAuthClient,
  OAuthCreateClientInput,
  OAuthUpdateClientByIdInput,
  OAuthUpdateClientsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = oAuthClientTable;
    this.queryKey = 'oAuthClient';
    this.aggregateName = 'OAuthClient';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
    this.hasAuditedPivots = true;
  }

  private applicationIdsPivotAudit() {
    return {
      aggregateName: 'OAuthApplicationClient',
      columns: Object.keys(getColumns(oAuthApplicationClientTable)),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: [],
      },
    };
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: OAuthCreateClientInput,
    model: typeof oAuthClientTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.applicationIds) && aggregate.applicationIds.length > 0) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.applicationIds.map((applicationId: string) => ({
        applicationId,
        clientId: model.id,
      }));
      await connection.insert(oAuthApplicationClientTable).values(links);
      await this.recordPivotLinks(
        this.applicationIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: OAuthUpdateClientByIdInput,
    model: typeof oAuthClientTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.applicationIds)) {
      const connection = this.getConnection(updateByIdOptions);
      const existingLinks = await connection.query.oAuthApplicationClient.findMany({
        where: { clientId: { eq: model.id } },
      });
      const existingIds = existingLinks.map((link: LiteralObject) => link.applicationId as string);
      const nextIds = aggregate.applicationIds as string[];
      const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
      const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

      if (idsToAdd.length > 0) {
        const links = idsToAdd.map((applicationId: string) => ({
          applicationId,
          clientId: model.id,
        }));
        await connection.insert(oAuthApplicationClientTable).values(links);
        await this.recordPivotLinks(
          this.applicationIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_CREATED,
          links,
          updateByIdOptions,
        );
      }

      if (idsToRemove.length > 0) {
        const linksToRemove = existingLinks.filter((link: LiteralObject) =>
          idsToRemove.includes(link.applicationId as string),
        );
        await connection
          .delete(oAuthApplicationClientTable)
          .where(
            and(
              eq(oAuthApplicationClientTable.clientId, model.id),
              inArray(oAuthApplicationClientTable.applicationId, idsToRemove),
            ),
          );
        await this.recordPivotLinks(
          this.applicationIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
  }

  // hook called before delete aggregates — records the links of audited pivots the delete cascades
  async deletingAggregateHook(
    readModels: () => Promise<(typeof oAuthClientTable.$inferSelect)[]>,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const applicationIdsLinks = await connection.query.oAuthApplicationClient.findMany({
      where: { clientId: { in: ids } },
    });
    await this.recordPivotLinks(
      this.applicationIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      applicationIdsLinks,
      deleteOptions,
    );
  }
}
