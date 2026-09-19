/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentMode } from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentModeByIdService } from '@app/business-partner-portal/payment-mode/application/find/business-partner-portal-find-payment-mode-by-id.service.js';
import { BusinessPartnerPortalPaymentModeFieldSchema } from '@app/business-partner-portal/payment-mode/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPaymentModeByIdHandler {
  constructor(private readonly findByIdService: BusinessPartnerPortalFindPaymentModeByIdService) {}

  @Format(BusinessPartnerPortalPaymentModeFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentMode> {
    const paymentMode = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!paymentMode) {
      throw new NotFoundException(`BusinessPartnerPortalPaymentMode with id: ${id}, not found`);
    }

    return paymentMode;
  }
}
