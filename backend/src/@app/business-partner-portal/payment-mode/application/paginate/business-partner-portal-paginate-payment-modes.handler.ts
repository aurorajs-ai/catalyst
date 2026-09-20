/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginatePaymentModesService } from '@app/business-partner-portal/payment-mode/application/paginate/business-partner-portal-paginate-payment-modes.service.js';
import { BusinessPartnerPortalPaymentModeFieldSchema } from '@app/business-partner-portal/payment-mode/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginatePaymentModesHandler {
  constructor(private readonly paginateService: BusinessPartnerPortalPaginatePaymentModesService) {}

  @Format(BusinessPartnerPortalPaymentModeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
