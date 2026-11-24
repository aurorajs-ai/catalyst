/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BusinessPartnerPortalPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalGetPaymentMethodsService } from '@app/business-partner-portal/payment-method/application/get/business-partner-portal-get-payment-methods.service.js';
import { BusinessPartnerPortalPaymentMethodFieldSchema } from '@app/business-partner-portal/payment-method/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetPaymentMethodsHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetPaymentMethodsService) {}

  @Format(BusinessPartnerPortalPaymentMethodFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentMethod[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
