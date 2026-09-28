/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalTaxFiscalPosition } from '@api/graphql.js';
import { BusinessPartnerPortalFindTaxFiscalPositionService } from '@app/business-partner-portal/tax-fiscal-position/application/find/business-partner-portal-find-tax-fiscal-position.service.js';
import { BusinessPartnerPortalTaxFiscalPositionFieldSchema } from '@app/business-partner-portal/tax-fiscal-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindTaxFiscalPositionHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindTaxFiscalPositionService) {}

  @Format(BusinessPartnerPortalTaxFiscalPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxFiscalPosition> {
    const taxFiscalPosition = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!taxFiscalPosition) {
      throw new NotFoundException(`BusinessPartnerPortalTaxFiscalPosition not found`);
    }

    return taxFiscalPosition;
  }
}
