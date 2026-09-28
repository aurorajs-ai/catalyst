/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { BusinessPartnerPortalCreateTaxInput, BusinessPartnerPortalTax } from '@api/graphql.js';
import { BusinessPartnerPortalCreateTaxService } from '@app/business-partner-portal/tax/application/create/business-partner-portal-create-tax.service.js';
import { BusinessPartnerPortalFindTaxByIdService } from '@app/business-partner-portal/tax/application/find/business-partner-portal-find-tax-by-id.service.js';
import { BusinessPartnerPortalTaxFieldSchema } from '@app/business-partner-portal/tax/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateTaxHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateTaxService,
    private readonly findByIdService: BusinessPartnerPortalFindTaxByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.tax.created')
  @ApplySchema({ schema: BusinessPartnerPortalTaxFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreateTaxInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTax> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
