/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateTaxGroupInput,
  BusinessPartnerPortalTaxGroup,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateTaxGroupService } from '@app/business-partner-portal/tax-group/application/create/business-partner-portal-create-tax-group.service.js';
import { BusinessPartnerPortalFindTaxGroupByIdService } from '@app/business-partner-portal/tax-group/application/find/business-partner-portal-find-tax-group-by-id.service.js';
import { BusinessPartnerPortalTaxGroupFieldSchema } from '@app/business-partner-portal/tax-group/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateTaxGroupHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateTaxGroupService,
    private readonly findByIdService: BusinessPartnerPortalFindTaxGroupByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.taxGroup.created')
  @ApplySchema({ schema: BusinessPartnerPortalTaxGroupFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreateTaxGroupInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxGroup> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
