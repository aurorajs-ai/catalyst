/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentMode } from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentModeService } from '@app/business-partner-portal/payment-mode/application/find/business-partner-portal-find-payment-mode.service.js';
import { BusinessPartnerPortalPaymentModeFieldSchema } from '@app/business-partner-portal/payment-mode/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPaymentModeHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindPaymentModeService) {}

  @Format(BusinessPartnerPortalPaymentModeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentMode> {
    const paymentMode = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!paymentMode) {
      throw new NotFoundException(`BusinessPartnerPortalPaymentMode not found`);
    }

    return paymentMode;
  }
}
