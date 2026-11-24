/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalPartnerPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalFindPartnerPaymentMethodByIdService } from '@app/business-partner-portal/partner-payment-method/application/find/business-partner-portal-find-partner-payment-method-by-id.service.js';
import { BusinessPartnerPortalPartnerPaymentMethodFieldSchema } from '@app/business-partner-portal/partner-payment-method/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPartnerPaymentMethodByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindPartnerPaymentMethodByIdService,
  ) {}

  @Format(BusinessPartnerPortalPartnerPaymentMethodFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerPaymentMethod> {
    const partnerPaymentMethod = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!partnerPaymentMethod) {
      throw new NotFoundException(
        `BusinessPartnerPortalPartnerPaymentMethod with id: ${id}, not found`,
      );
    }

    return partnerPaymentMethod;
  }
}
