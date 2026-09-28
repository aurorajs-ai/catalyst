/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { BusinessPartnerPortalTaxGroup } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteTaxGroupsService } from '@app/business-partner-portal/tax-group/application/delete/business-partner-portal-delete-tax-groups.service.js';
import { BusinessPartnerPortalGetTaxGroupsService } from '@app/business-partner-portal/tax-group/application/get/business-partner-portal-get-tax-groups.service.js';
import { BusinessPartnerPortalTaxGroupFieldSchema } from '@app/business-partner-portal/tax-group/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteTaxGroupsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BusinessPartnerPortalDeleteTaxGroupsService,
    private readonly getService: BusinessPartnerPortalGetTaxGroupsService,
  ) {}

  @EmitEvent('businessPartnerPortal.taxGroup.deleted')
  @Format(BusinessPartnerPortalTaxGroupFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxGroup[]> {
    const taxGroups = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return taxGroups;
  }
}
