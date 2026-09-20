/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentCollectionMode } from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentCollectionModeService } from '@app/business-partner-portal/payment-collection-mode/application/find/business-partner-portal-find-payment-collection-mode.service.js';
import { BusinessPartnerPortalPaymentCollectionModeFieldSchema } from '@app/business-partner-portal/payment-collection-mode/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPaymentCollectionModeHandler {
  constructor(
    private readonly findService: BusinessPartnerPortalFindPaymentCollectionModeService,
  ) {}

  @Format(BusinessPartnerPortalPaymentCollectionModeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentCollectionMode> {
    const paymentCollectionMode = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!paymentCollectionMode) {
      throw new NotFoundException(`BusinessPartnerPortalPaymentCollectionMode not found`);
    }

    return paymentCollectionMode;
  }
}
