/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import {
  BusinessPartnerPortalTaxGroup,
  BusinessPartnerPortalUpdateTaxGroupsInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetTaxGroupsService } from '@app/business-partner-portal/tax-group/application/get/business-partner-portal-get-tax-groups.service.js';
import { BusinessPartnerPortalUpdateTaxGroupsService } from '@app/business-partner-portal/tax-group/application/update/business-partner-portal-update-tax-groups.service.js';
import { BusinessPartnerPortalTaxGroupFieldSchema } from '@app/business-partner-portal/tax-group/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateTaxGroupsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BusinessPartnerPortalUpdateTaxGroupsService,
    private readonly getService: BusinessPartnerPortalGetTaxGroupsService,
  ) {}

  @EmitEvent('businessPartnerPortal.taxGroup.updated')
  @ApplySchema({ schema: BusinessPartnerPortalTaxGroupFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateTaxGroupsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxGroup[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
