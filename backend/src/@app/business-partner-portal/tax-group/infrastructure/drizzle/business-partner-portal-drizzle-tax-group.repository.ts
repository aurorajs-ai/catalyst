/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateTaxGroupInput,
  BusinessPartnerPortalTaxGroup,
  BusinessPartnerPortalUpdateTaxGroupByIdInput,
  BusinessPartnerPortalUpdateTaxGroupsInput,
} from '@api/graphql.js';
import { businessPartnerPortalTaxGroupTable } from '@app/business-partner-portal/tax-group/infrastructure/drizzle/business-partner-portal-drizzle-tax-group.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzleTaxGroupRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalTaxGroupTable.$inferSelect,
  BusinessPartnerPortalTaxGroup,
  BusinessPartnerPortalCreateTaxGroupInput,
  BusinessPartnerPortalUpdateTaxGroupByIdInput,
  BusinessPartnerPortalUpdateTaxGroupsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalTaxGroupTable;
    this.queryKey = 'businessPartnerPortalTaxGroup';
    this.aggregateName = 'BusinessPartnerPortalTaxGroup';
  }
}
