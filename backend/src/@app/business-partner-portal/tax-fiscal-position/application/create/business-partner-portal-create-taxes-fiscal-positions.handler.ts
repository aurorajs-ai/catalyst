/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalCreateTaxFiscalPositionInput } from '@api/graphql.js';
import { BusinessPartnerPortalCreateTaxesFiscalPositionsService } from '@app/business-partner-portal/tax-fiscal-position/application/create/business-partner-portal-create-taxes-fiscal-positions.service.js';
import { BusinessPartnerPortalTaxFiscalPositionFieldSchema } from '@app/business-partner-portal/tax-fiscal-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateTaxesFiscalPositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateTaxesFiscalPositionsService,
  ) {}

  @EmitEvent('businessPartnerPortal.taxFiscalPosition.created', { returnInputPayload: true })
  @ApplySchema({ schema: BusinessPartnerPortalTaxFiscalPositionFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreateTaxFiscalPositionInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
