/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalTaxFiscalPosition,
  BusinessPartnerPortalUpdateTaxesFiscalPositionsInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetTaxesFiscalPositionsService } from '@app/business-partner-portal/tax-fiscal-position/application/get/business-partner-portal-get-taxes-fiscal-positions.service.js';
import { BusinessPartnerPortalUpdateTaxesFiscalPositionsService } from '@app/business-partner-portal/tax-fiscal-position/application/update/business-partner-portal-update-taxes-fiscal-positions.service.js';
import { BusinessPartnerPortalTaxFiscalPositionFieldSchema } from '@app/business-partner-portal/tax-fiscal-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateTaxesFiscalPositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BusinessPartnerPortalUpdateTaxesFiscalPositionsService,
    private readonly getService: BusinessPartnerPortalGetTaxesFiscalPositionsService,
  ) {}

  @EmitEvent('businessPartnerPortal.taxFiscalPosition.updated')
  @ApplySchema({ schema: BusinessPartnerPortalTaxFiscalPositionFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateTaxesFiscalPositionsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxFiscalPosition[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
