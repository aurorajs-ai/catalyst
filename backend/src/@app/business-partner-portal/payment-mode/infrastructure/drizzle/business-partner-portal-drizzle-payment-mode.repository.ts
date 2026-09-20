/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePaymentModeInput,
  BusinessPartnerPortalPaymentMode,
  BusinessPartnerPortalUpdatePaymentModeByIdInput,
  BusinessPartnerPortalUpdatePaymentModesInput,
} from '@api/graphql.js';
import { businessPartnerPortalPaymentModeTable } from '@app/business-partner-portal/payment-mode/infrastructure/drizzle/business-partner-portal-drizzle-payment-mode.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzlePaymentModeRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalPaymentModeTable.$inferSelect,
  BusinessPartnerPortalPaymentMode,
  BusinessPartnerPortalCreatePaymentModeInput,
  BusinessPartnerPortalUpdatePaymentModeByIdInput,
  BusinessPartnerPortalUpdatePaymentModesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalPaymentModeTable;
    this.queryKey = 'businessPartnerPortalPaymentMode';
    this.aggregateName = 'BusinessPartnerPortalPaymentMode';
  }
}
