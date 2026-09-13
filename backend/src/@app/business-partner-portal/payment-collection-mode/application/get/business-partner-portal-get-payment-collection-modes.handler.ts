/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentCollectionMode } from '@api/graphql';
import { BusinessPartnerPortalGetPaymentCollectionModesService } from '@app/business-partner-portal/payment-collection-mode/application/get/business-partner-portal-get-payment-collection-modes.service';
import { BusinessPartnerPortalPaymentCollectionModeFieldSchema } from '@app/business-partner-portal/payment-collection-mode/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetPaymentCollectionModesHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetPaymentCollectionModesService) {}

  @Format(BusinessPartnerPortalPaymentCollectionModeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentCollectionMode[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
