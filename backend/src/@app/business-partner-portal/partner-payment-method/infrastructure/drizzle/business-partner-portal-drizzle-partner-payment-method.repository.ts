/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerPaymentMethodInput,
  BusinessPartnerPortalPartnerPaymentMethod,
  BusinessPartnerPortalUpdatePartnerPaymentMethodByIdInput,
  BusinessPartnerPortalUpdatePartnerPaymentMethodsInput,
} from '@api/graphql.js';
import { businessPartnerPortalPartnerPaymentMethodTable } from '@app/business-partner-portal/partner-payment-method/infrastructure/drizzle/business-partner-portal-drizzle-partner-payment-method.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzlePartnerPaymentMethodRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalPartnerPaymentMethodTable.$inferSelect,
  BusinessPartnerPortalPartnerPaymentMethod,
  BusinessPartnerPortalCreatePartnerPaymentMethodInput,
  BusinessPartnerPortalUpdatePartnerPaymentMethodByIdInput,
  BusinessPartnerPortalUpdatePartnerPaymentMethodsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = businessPartnerPortalPartnerPaymentMethodTable;
    this.queryKey = 'businessPartnerPortalPartnerPaymentMethod';
    this.aggregateName = 'BusinessPartnerPortalPartnerPaymentMethod';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: ['accountNumber', 'routingNumber', 'iban', 'swiftCode'],
    };
  }
}
