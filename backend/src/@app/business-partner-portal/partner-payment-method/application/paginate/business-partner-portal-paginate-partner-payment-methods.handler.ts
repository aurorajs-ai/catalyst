/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginatePartnerPaymentMethodsService } from '@app/business-partner-portal/partner-payment-method/application/paginate/business-partner-portal-paginate-partner-payment-methods.service.js';
import { BusinessPartnerPortalPartnerPaymentMethodFieldSchema } from '@app/business-partner-portal/partner-payment-method/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginatePartnerPaymentMethodsHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginatePartnerPaymentMethodsService,
  ) {}

  @Format(BusinessPartnerPortalPartnerPaymentMethodFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
