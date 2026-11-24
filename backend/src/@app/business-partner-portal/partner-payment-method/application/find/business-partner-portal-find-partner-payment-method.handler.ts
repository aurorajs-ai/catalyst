/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalPartnerPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalFindPartnerPaymentMethodService } from '@app/business-partner-portal/partner-payment-method/application/find/business-partner-portal-find-partner-payment-method.service.js';
import { BusinessPartnerPortalPartnerPaymentMethodFieldSchema } from '@app/business-partner-portal/partner-payment-method/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPartnerPaymentMethodHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindPartnerPaymentMethodService) {}

  @Format(BusinessPartnerPortalPartnerPaymentMethodFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerPaymentMethod> {
    const partnerPaymentMethod = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!partnerPaymentMethod) {
      throw new NotFoundException(`BusinessPartnerPortalPartnerPaymentMethod not found`);
    }

    return partnerPaymentMethod;
  }
}
