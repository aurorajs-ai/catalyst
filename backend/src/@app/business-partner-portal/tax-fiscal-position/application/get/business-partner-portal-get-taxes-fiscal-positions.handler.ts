/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalTaxFiscalPosition } from '@api/graphql.js';
import { BusinessPartnerPortalGetTaxesFiscalPositionsService } from '@app/business-partner-portal/tax-fiscal-position/application/get/business-partner-portal-get-taxes-fiscal-positions.service.js';
import { BusinessPartnerPortalTaxFiscalPositionFieldSchema } from '@app/business-partner-portal/tax-fiscal-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetTaxesFiscalPositionsHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetTaxesFiscalPositionsService) {}

  @Format(BusinessPartnerPortalTaxFiscalPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxFiscalPosition[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
