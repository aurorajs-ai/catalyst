/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalPartnerPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalGetPartnerPaymentMethodsService } from '@app/business-partner-portal/partner-payment-method/application/get/business-partner-portal-get-partner-payment-methods.service.js';
import { BusinessPartnerPortalPartnerPaymentMethodFieldSchema } from '@app/business-partner-portal/partner-payment-method/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetPartnerPaymentMethodsHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetPartnerPaymentMethodsService) {}

  @Format(BusinessPartnerPortalPartnerPaymentMethodFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerPaymentMethod[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
