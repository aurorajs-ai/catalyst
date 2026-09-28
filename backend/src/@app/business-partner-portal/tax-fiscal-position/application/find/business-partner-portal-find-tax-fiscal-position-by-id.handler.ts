/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalTaxFiscalPosition } from '@api/graphql.js';
import { BusinessPartnerPortalFindTaxFiscalPositionByIdService } from '@app/business-partner-portal/tax-fiscal-position/application/find/business-partner-portal-find-tax-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalTaxFiscalPositionFieldSchema } from '@app/business-partner-portal/tax-fiscal-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindTaxFiscalPositionByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindTaxFiscalPositionByIdService,
  ) {}

  @Format(BusinessPartnerPortalTaxFiscalPositionFieldSchema)
  async main(
    taxId: string,
    fiscalPositionId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxFiscalPosition> {
    const taxFiscalPosition = await this.findByIdService.main(
      taxId,
      fiscalPositionId,
      constraint,
      handlerMeta,
    );

    if (!taxFiscalPosition) {
      throw new NotFoundException(
        `BusinessPartnerPortalTaxFiscalPosition with taxId: ${taxId}, fiscalPositionId: ${fiscalPositionId}, not found`,
      );
    }

    return taxFiscalPosition;
  }
}
