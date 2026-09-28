/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { BusinessPartnerPortalTax, BusinessPartnerPortalUpdateTaxesInput } from '@api/graphql.js';
import { BusinessPartnerPortalGetTaxesService } from '@app/business-partner-portal/tax/application/get/business-partner-portal-get-taxes.service.js';
import { BusinessPartnerPortalUpdateTaxesService } from '@app/business-partner-portal/tax/application/update/business-partner-portal-update-taxes.service.js';
import { BusinessPartnerPortalTaxFieldSchema } from '@app/business-partner-portal/tax/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateTaxesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BusinessPartnerPortalUpdateTaxesService,
    private readonly getService: BusinessPartnerPortalGetTaxesService,
  ) {}

  @EmitEvent('businessPartnerPortal.tax.updated')
  @ApplySchema({ schema: BusinessPartnerPortalTaxFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateTaxesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTax[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
