/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalBusinessPartnerLegalEntity,
  BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput,
  BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdInput,
  BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput,
} from '@api/graphql.js';
import { businessPartnerPortalBusinessPartnerLegalEntityTable } from '@app/business-partner-portal/business-partner-legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-business-partner-legal-entity.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzleBusinessPartnerLegalEntityRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalBusinessPartnerLegalEntityTable.$inferSelect,
  BusinessPartnerPortalBusinessPartnerLegalEntity,
  BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput,
  BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdInput,
  BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalBusinessPartnerLegalEntityTable;
    this.queryKey = 'businessPartnerPortalBusinessPartnerLegalEntity';
    this.aggregateName = 'BusinessPartnerPortalBusinessPartnerLegalEntity';
  }
}
