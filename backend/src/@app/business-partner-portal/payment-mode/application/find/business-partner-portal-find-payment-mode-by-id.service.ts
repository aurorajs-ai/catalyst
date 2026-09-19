/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentMode } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzlePaymentModeRepository } from '@app/business-partner-portal/payment-mode/infrastructure/drizzle/business-partner-portal-drizzle-payment-mode.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPaymentModeByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzlePaymentModeRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentMode> {
    const paymentMode = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return paymentMode;
  }
}
