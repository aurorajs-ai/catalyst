/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalTaxFiscalPosition } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteTaxFiscalPositionByIdService } from '@app/business-partner-portal/tax-fiscal-position/application/delete/business-partner-portal-delete-tax-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalFindTaxFiscalPositionByIdService } from '@app/business-partner-portal/tax-fiscal-position/application/find/business-partner-portal-find-tax-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalTaxFiscalPositionFieldSchema } from '@app/business-partner-portal/tax-fiscal-position/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteTaxFiscalPositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteTaxFiscalPositionByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindTaxFiscalPositionByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.taxFiscalPosition.deleted')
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

    await this.deleteByIdService.main(taxId, fiscalPositionId, constraint, handlerMeta);

    return taxFiscalPosition;
  }
}
