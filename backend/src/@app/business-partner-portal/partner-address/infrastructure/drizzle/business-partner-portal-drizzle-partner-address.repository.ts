/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerAddressInput,
  BusinessPartnerPortalPartnerAddress,
  BusinessPartnerPortalUpdatePartnerAddressByIdInput,
  BusinessPartnerPortalUpdatePartnerAddressesInput,
} from '@api/graphql.js';
import { businessPartnerPortalPartnerAddressTable } from '@app/business-partner-portal/partner-address/infrastructure/drizzle/business-partner-portal-drizzle-partner-address.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzlePartnerAddressRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalPartnerAddressTable.$inferSelect,
  BusinessPartnerPortalPartnerAddress,
  BusinessPartnerPortalCreatePartnerAddressInput,
  BusinessPartnerPortalUpdatePartnerAddressByIdInput,
  BusinessPartnerPortalUpdatePartnerAddressesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalPartnerAddressTable;
    this.queryKey = 'businessPartnerPortalPartnerAddress';
    this.aggregateName = 'BusinessPartnerPortalPartnerAddress';
  }
}
