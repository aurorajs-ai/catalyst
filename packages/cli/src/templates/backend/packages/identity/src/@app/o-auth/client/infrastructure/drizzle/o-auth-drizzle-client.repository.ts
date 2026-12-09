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
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = oAuthClientTable;
    this.queryKey = 'oAuthClient';
    this.aggregateName = 'OAuthClient';
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: OAuthCreateClientInput,
    model: typeof oAuthClientTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.applicationIds) && aggregate.applicationIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection
          .insert(oAuthApplicationClientTable)
          .values(
            aggregate.applicationIds.map((applicationId: string) => ({
              applicationId,
              clientId: model.id,
            })),
          );
      } catch (error) {
        console.error('[Error] OAuthDrizzleClientRepository:', error);
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: OAuthUpdateClientByIdInput,
    model: typeof oAuthClientTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.applicationIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks = await connection.query.oAuthApplicationClient.findMany({
          where: { clientId: { eq: model.id } },
        });
        const existingIds = existingLinks.map(
          (link: LiteralObject) => link.applicationId as string,
        );
        const nextIds = aggregate.applicationIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection
            .insert(oAuthApplicationClientTable)
            .values(
              idsToAdd.map((applicationId: string) => ({ applicationId, clientId: model.id })),
            );
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(oAuthApplicationClientTable)
            .where(
              and(
                eq(oAuthApplicationClientTable.clientId, model.id),
                inArray(oAuthApplicationClientTable.applicationId, idsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] OAuthDrizzleClientRepository:', error);
      }
    }
  }
}
