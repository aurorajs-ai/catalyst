/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityInput,
  BusinessPartnerPortalLegalEntity,
  BusinessPartnerPortalUpdateLegalEntitiesInput,
  BusinessPartnerPortalUpdateLegalEntityByIdInput,
} from '@api/graphql.js';
import { businessPartnerPortalBusinessPartnerLegalEntityTable } from '@app/business-partner-portal/business-partner-legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-business-partner-legal-entity.schema.js';
import { businessPartnerPortalLegalEntityTable } from '@app/business-partner-portal/legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity.schema.js';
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
export class BusinessPartnerPortalDrizzleLegalEntityRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalLegalEntityTable.$inferSelect,
  BusinessPartnerPortalLegalEntity,
  BusinessPartnerPortalCreateLegalEntityInput,
  BusinessPartnerPortalUpdateLegalEntityByIdInput,
  BusinessPartnerPortalUpdateLegalEntitiesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalLegalEntityTable;
    this.queryKey = 'businessPartnerPortalLegalEntity';
    this.aggregateName = 'BusinessPartnerPortalLegalEntity';
  }

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: BusinessPartnerPortalCreateLegalEntityInput,
    model: typeof businessPartnerPortalLegalEntityTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.businessPartnerIds) && aggregate.businessPartnerIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection.insert(businessPartnerPortalBusinessPartnerLegalEntityTable).values(
          aggregate.businessPartnerIds.map((businessPartnerId: string) => ({
            businessPartnerId,
            legalEntityId: model.id,
          })),
        );
      } catch (error) {
        console.error('[Error] BusinessPartnerPortalDrizzleLegalEntityRepository:', error);
        throw error;
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: BusinessPartnerPortalUpdateLegalEntityByIdInput,
    model: typeof businessPartnerPortalLegalEntityTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.businessPartnerIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks =
          await connection.query.businessPartnerPortalBusinessPartnerLegalEntity.findMany({
            where: { legalEntityId: { eq: model.id } },
          });
        const existingIds = existingLinks.map(
          (link: LiteralObject) => link.businessPartnerId as string,
        );
        const nextIds = aggregate.businessPartnerIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection.insert(businessPartnerPortalBusinessPartnerLegalEntityTable).values(
            idsToAdd.map((businessPartnerId: string) => ({
              businessPartnerId,
              legalEntityId: model.id,
            })),
          );
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(businessPartnerPortalBusinessPartnerLegalEntityTable)
            .where(
              and(
                eq(businessPartnerPortalBusinessPartnerLegalEntityTable.legalEntityId, model.id),
                inArray(
                  businessPartnerPortalBusinessPartnerLegalEntityTable.businessPartnerId,
                  idsToRemove,
                ),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] BusinessPartnerPortalDrizzleLegalEntityRepository:', error);
        throw error;
      }
    }
  }
}
