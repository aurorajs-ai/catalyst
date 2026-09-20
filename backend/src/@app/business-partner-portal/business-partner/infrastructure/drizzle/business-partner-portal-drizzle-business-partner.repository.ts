/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import {
  BusinessPartnerPortalBusinessPartner,
  BusinessPartnerPortalCreateBusinessPartnerInput,
  BusinessPartnerPortalUpdateBusinessPartnerByIdInput,
  BusinessPartnerPortalUpdateBusinessPartnersInput,
} from '@api/graphql.js';
import { businessPartnerPortalBusinessPartnerTable } from '@app/business-partner-portal/business-partner/infrastructure/drizzle/business-partner-portal-drizzle-business-partner.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzleBusinessPartnerRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalBusinessPartnerTable.$inferSelect,
  BusinessPartnerPortalBusinessPartner,
  BusinessPartnerPortalCreateBusinessPartnerInput,
  BusinessPartnerPortalUpdateBusinessPartnerByIdInput,
  BusinessPartnerPortalUpdateBusinessPartnersInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalBusinessPartnerTable;
    this.queryKey = 'businessPartnerPortalBusinessPartner';
    this.aggregateName = 'BusinessPartnerPortalBusinessPartner';
  }
}
