/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application.module.yaml
 */
import {
  OAuthApplication,
  OAuthCreateApplicationInput,
  OAuthUpdateApplicationByIdInput,
  OAuthUpdateApplicationsInput,
} from '@api/graphql.js';
import { oAuthApplicationClientTable } from '@app/o-auth/application-client/infrastructure/drizzle/o-auth-drizzle-application-client.schema.js';
import { oAuthApplicationTable } from '@app/o-auth/application/infrastructure/drizzle/o-auth-drizzle-application.schema.js';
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
export class OAuthDrizzleApplicationRepository extends DrizzleCatalystRepository<
  typeof oAuthApplicationTable.$inferSelect,
  OAuthApplication,
  OAuthCreateApplicationInput,
  OAuthUpdateApplicationByIdInput,
  OAuthUpdateApplicationsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = oAuthApplicationTable;
    this.queryKey = 'oAuthApplication';
    this.aggregateName = 'OAuthApplication';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: ['secret'],
    };
    this.hasAuditedPivots = true;
  }

  private clientIdsPivotAudit() {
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
    aggregate: OAuthCreateApplicationInput,
    model: typeof oAuthApplicationTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.clientIds) && aggregate.clientIds.length > 0) {
      const connection = this.getConnection(createOptions);
      const links = aggregate.clientIds.map((clientId: string) => ({
        clientId,
        applicationId: model.id,
      }));
      await connection.insert(oAuthApplicationClientTable).values(links);
      await this.recordPivotLinks(
        this.clientIdsPivotAudit(),
        AuditingSideEffectEvent.BULK_CREATED,
        links,
        createOptions,
      );
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: OAuthUpdateApplicationByIdInput,
    model: typeof oAuthApplicationTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.clientIds)) {
      const connection = this.getConnection(updateByIdOptions);
      const existingLinks = await connection.query.oAuthApplicationClient.findMany({
        where: { applicationId: { eq: model.id } },
      });
      const existingIds = existingLinks.map((link: LiteralObject) => link.clientId as string);
      const nextIds = aggregate.clientIds as string[];
      const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
      const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

      if (idsToAdd.length > 0) {
        const links = idsToAdd.map((clientId: string) => ({ clientId, applicationId: model.id }));
        await connection.insert(oAuthApplicationClientTable).values(links);
        await this.recordPivotLinks(
          this.clientIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_CREATED,
          links,
          updateByIdOptions,
        );
      }

      if (idsToRemove.length > 0) {
        const linksToRemove = existingLinks.filter((link: LiteralObject) =>
          idsToRemove.includes(link.clientId as string),
        );
        await connection
          .delete(oAuthApplicationClientTable)
          .where(
            and(
              eq(oAuthApplicationClientTable.applicationId, model.id),
              inArray(oAuthApplicationClientTable.clientId, idsToRemove),
            ),
          );
        await this.recordPivotLinks(
          this.clientIdsPivotAudit(),
          AuditingSideEffectEvent.BULK_DELETED,
          linksToRemove,
          updateByIdOptions,
        );
      }
    }
  }

  // hook called before delete aggregates — records the links of audited pivots the delete cascades
  async deletingAggregateHook(
    readModels: () => Promise<(typeof oAuthApplicationTable.$inferSelect)[]>,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const clientIdsLinks = await connection.query.oAuthApplicationClient.findMany({
      where: { applicationId: { in: ids } },
    });
    await this.recordPivotLinks(
      this.clientIdsPivotAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      clientIdsLinks,
      deleteOptions,
    );
  }
}
