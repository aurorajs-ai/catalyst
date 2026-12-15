/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 */
import {
  HubApp,
  HubCreateAppInput,
  HubUpdateAppByIdInput,
  HubUpdateAppsInput,
} from '@api/graphql.js';
import { hubAppTable } from '@app/hub/app/infrastructure/drizzle/hub-drizzle-app.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

// MANUALLY MAINTAINED — m2m pivot-sync hooks REMOVED (mirror of the Sequelize
// incumbent, which had none): hub's launchpad pivot rows (hub_app_account) are
// created LAZILY by the dedicated toggle-favorite / save-my-launchpad-layout
// handlers (BR-HUB-APP-ACCOUNT-002), never through app create/update. The API
// inputs deliberately expose NO `accountIds` field, so the codegen's generic
// pivot-sync hooks reference a field that does not exist and are dead code.
// If a future yaml regen re-emits them, remove them again (or gate the codegen).

@Injectable()
export class HubDrizzleAppRepository extends DrizzleCatalystRepository<
  typeof hubAppTable.$inferSelect,
  HubApp,
  HubCreateAppInput,
  HubUpdateAppByIdInput,
  HubUpdateAppsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = hubAppTable;
    this.queryKey = 'hubApp';
    this.aggregateName = 'HubApp';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: HubCreateAppInput,
    model: typeof hubAppTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.accountIds) && aggregate.accountIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection
          .insert(hubAppAccountTable)
          .values(
            aggregate.accountIds.map((accountId: string) => ({ accountId, appId: model.id })),
          );
      } catch (error) {
        console.error('[Error] HubDrizzleAppRepository:', error);
        throw error;
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: HubUpdateAppByIdInput,
    model: typeof hubAppTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.accountIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks = await connection.query.hubAppAccount.findMany({
          where: { appId: { eq: model.id } },
        });
        const existingIds = existingLinks.map((link: LiteralObject) => link.accountId as string);
        const nextIds = aggregate.accountIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection
            .insert(hubAppAccountTable)
            .values(idsToAdd.map((accountId: string) => ({ accountId, appId: model.id })));
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(hubAppAccountTable)
            .where(
              and(
                eq(hubAppAccountTable.appId, model.id),
                inArray(hubAppAccountTable.accountId, idsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] HubDrizzleAppRepository:', error);
        throw error;
      }
    }
  }
}
