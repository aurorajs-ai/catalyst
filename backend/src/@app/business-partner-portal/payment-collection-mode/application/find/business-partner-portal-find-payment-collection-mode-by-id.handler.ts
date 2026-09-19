/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentCollectionMode } from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentCollectionModeByIdService } from '@app/business-partner-portal/payment-collection-mode/application/find/business-partner-portal-find-payment-collection-mode-by-id.service.js';
import { BusinessPartnerPortalPaymentCollectionModeFieldSchema } from '@app/business-partner-portal/payment-collection-mode/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPaymentCollectionModeByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindPaymentCollectionModeByIdService,
  ) {}

  @Format(BusinessPartnerPortalPaymentCollectionModeFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentCollectionMode> {
    const paymentCollectionMode = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!paymentCollectionMode) {
      throw new NotFoundException(
        `BusinessPartnerPortalPaymentCollectionMode with id: ${id}, not found`,
      );
    }

    return paymentCollectionMode;
  }
}
