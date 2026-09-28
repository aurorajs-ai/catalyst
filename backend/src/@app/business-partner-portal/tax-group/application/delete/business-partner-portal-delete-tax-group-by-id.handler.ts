/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { BusinessPartnerPortalTaxGroup } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteTaxGroupByIdService } from '@app/business-partner-portal/tax-group/application/delete/business-partner-portal-delete-tax-group-by-id.service.js';
import { BusinessPartnerPortalFindTaxGroupByIdService } from '@app/business-partner-portal/tax-group/application/find/business-partner-portal-find-tax-group-by-id.service.js';
import { BusinessPartnerPortalTaxGroupFieldSchema } from '@app/business-partner-portal/tax-group/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteTaxGroupByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteTaxGroupByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindTaxGroupByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.taxGroup.deleted')
  @Format(BusinessPartnerPortalTaxGroupFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxGroup> {
    const taxGroup = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!taxGroup) {
      throw new NotFoundException(`BusinessPartnerPortalTaxGroup with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return taxGroup;
  }
}
