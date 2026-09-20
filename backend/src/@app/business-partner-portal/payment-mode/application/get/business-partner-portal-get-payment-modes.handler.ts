/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentMode } from '@api/graphql.js';
import { BusinessPartnerPortalGetPaymentModesService } from '@app/business-partner-portal/payment-mode/application/get/business-partner-portal-get-payment-modes.service.js';
import { BusinessPartnerPortalPaymentModeFieldSchema } from '@app/business-partner-portal/payment-mode/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetPaymentModesHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetPaymentModesService) {}

  @Format(BusinessPartnerPortalPaymentModeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentMode[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
