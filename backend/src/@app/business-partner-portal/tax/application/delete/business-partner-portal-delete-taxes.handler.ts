/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { BusinessPartnerPortalTax } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteTaxesService } from '@app/business-partner-portal/tax/application/delete/business-partner-portal-delete-taxes.service.js';
import { BusinessPartnerPortalGetTaxesService } from '@app/business-partner-portal/tax/application/get/business-partner-portal-get-taxes.service.js';
import { BusinessPartnerPortalTaxFieldSchema } from '@app/business-partner-portal/tax/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteTaxesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BusinessPartnerPortalDeleteTaxesService,
    private readonly getService: BusinessPartnerPortalGetTaxesService,
  ) {}

  @EmitEvent('businessPartnerPortal.tax.deleted')
  @Format(BusinessPartnerPortalTaxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTax[]> {
    const taxes = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return taxes;
  }
}
