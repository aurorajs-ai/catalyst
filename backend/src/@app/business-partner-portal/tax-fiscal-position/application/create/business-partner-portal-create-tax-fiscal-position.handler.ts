/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateTaxFiscalPositionInput,
  BusinessPartnerPortalTaxFiscalPosition,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateTaxFiscalPositionService } from '@app/business-partner-portal/tax-fiscal-position/application/create/business-partner-portal-create-tax-fiscal-position.service.js';
import { BusinessPartnerPortalFindTaxFiscalPositionByIdService } from '@app/business-partner-portal/tax-fiscal-position/application/find/business-partner-portal-find-tax-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalTaxFiscalPositionFieldSchema } from '@app/business-partner-portal/tax-fiscal-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateTaxFiscalPositionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateTaxFiscalPositionService,
    private readonly findByIdService: BusinessPartnerPortalFindTaxFiscalPositionByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.taxFiscalPosition.created')
  @ApplySchema({ schema: BusinessPartnerPortalTaxFiscalPositionFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreateTaxFiscalPositionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTaxFiscalPosition> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(
      payload.taxId,
      payload.fiscalPositionId,
      {},
      handlerMeta,
    );
  }
}
