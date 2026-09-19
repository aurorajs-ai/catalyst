/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePaymentCollectionModeInput,
  BusinessPartnerPortalPaymentCollectionMode,
  BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput,
  BusinessPartnerPortalUpdatePaymentCollectionModesInput,
} from '@api/graphql.js';
import { businessPartnerPortalPaymentCollectionModeTable } from '@app/business-partner-portal/payment-collection-mode/infrastructure/drizzle/business-partner-portal-drizzle-payment-collection-mode.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzlePaymentCollectionModeRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalPaymentCollectionModeTable.$inferSelect,
  BusinessPartnerPortalPaymentCollectionMode,
  BusinessPartnerPortalCreatePaymentCollectionModeInput,
  BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput,
  BusinessPartnerPortalUpdatePaymentCollectionModesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalPaymentCollectionModeTable;
    this.queryKey = 'businessPartnerPortalPaymentCollectionMode';
    this.aggregateName = 'BusinessPartnerPortalPaymentCollectionMode';
  }
}
