/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BusinessPartnerPortalPaginatePaymentCollectionModesService } from '@app/business-partner-portal/payment-collection-mode/application/paginate/business-partner-portal-paginate-payment-collection-modes.service';
import { BusinessPartnerPortalPaymentCollectionModeFieldSchema } from '@app/business-partner-portal/payment-collection-mode/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginatePaymentCollectionModesHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginatePaymentCollectionModesService,
  ) {}

  @Format(BusinessPartnerPortalPaymentCollectionModeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
