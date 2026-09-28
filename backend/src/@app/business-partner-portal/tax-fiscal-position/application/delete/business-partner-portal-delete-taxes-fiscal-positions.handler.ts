/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalTaxFiscalPosition } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteTaxesFiscalPositionsService } from '@app/business-partner-portal/tax-fiscal-position/application/delete/business-partner-portal-delete-taxes-fiscal-positions.service.js';
import { BusinessPartnerPortalGetTaxesFiscalPositionsService } from '@app/business-partner-portal/tax-fiscal-position/application/get/business-partner-portal-get-taxes-fiscal-positions.service.js';
import { BusinessPartnerPortalTaxFiscalPositionFieldSchema } from '@app/business-partner-portal/tax-fiscal-position/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteTaxesFiscalPositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BusinessPartnerPortalDeleteTaxesFiscalPositionsService,
    private readonly getService: BusinessPartnerPortalGetTaxesFiscalPositionsService,
  ) {}

  @EmitEvent('businessPartnerPortal.taxFiscalPosition.deleted')
  @Format(BusinessPartnerPortalTaxFiscalPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxFiscalPosition[]> {
    const taxesFiscalPositions = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return taxesFiscalPositions;
  }
}
