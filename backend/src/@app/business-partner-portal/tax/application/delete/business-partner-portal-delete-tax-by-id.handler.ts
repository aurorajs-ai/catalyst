/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { BusinessPartnerPortalTax } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteTaxByIdService } from '@app/business-partner-portal/tax/application/delete/business-partner-portal-delete-tax-by-id.service.js';
import { BusinessPartnerPortalFindTaxByIdService } from '@app/business-partner-portal/tax/application/find/business-partner-portal-find-tax-by-id.service.js';
import { BusinessPartnerPortalTaxFieldSchema } from '@app/business-partner-portal/tax/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteTaxByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteTaxByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindTaxByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.tax.deleted')
  @Format(BusinessPartnerPortalTaxFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTax> {
    const tax = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!tax) {
      throw new NotFoundException(`BusinessPartnerPortalTax with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return tax;
  }
}
