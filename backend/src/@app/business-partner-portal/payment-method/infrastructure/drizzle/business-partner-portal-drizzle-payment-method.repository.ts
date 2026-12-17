/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import {
  BusinessPartnerPortalCreatePaymentMethodInput,
  BusinessPartnerPortalPaymentMethod,
  BusinessPartnerPortalUpdatePaymentMethodByIdInput,
  BusinessPartnerPortalUpdatePaymentMethodsInput,
} from '@api/graphql.js';
import { businessPartnerPortalPaymentMethodTable } from '@app/business-partner-portal/payment-method/infrastructure/drizzle/business-partner-portal-drizzle-payment-method.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzlePaymentMethodRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalPaymentMethodTable.$inferSelect,
  BusinessPartnerPortalPaymentMethod,
  BusinessPartnerPortalCreatePaymentMethodInput,
  BusinessPartnerPortalUpdatePaymentMethodByIdInput,
  BusinessPartnerPortalUpdatePaymentMethodsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = businessPartnerPortalPaymentMethodTable;
    this.queryKey = 'businessPartnerPortalPaymentMethod';
    this.aggregateName = 'BusinessPartnerPortalPaymentMethod';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
