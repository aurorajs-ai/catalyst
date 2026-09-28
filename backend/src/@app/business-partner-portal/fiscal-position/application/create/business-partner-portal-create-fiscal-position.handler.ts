/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateFiscalPositionInput,
  BusinessPartnerPortalFiscalPosition,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateFiscalPositionService } from '@app/business-partner-portal/fiscal-position/application/create/business-partner-portal-create-fiscal-position.service.js';
import { BusinessPartnerPortalFindFiscalPositionByIdService } from '@app/business-partner-portal/fiscal-position/application/find/business-partner-portal-find-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalFiscalPositionFieldSchema } from '@app/business-partner-portal/fiscal-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateFiscalPositionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateFiscalPositionService,
    private readonly findByIdService: BusinessPartnerPortalFindFiscalPositionByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.fiscalPosition.created')
  @ApplySchema({ schema: BusinessPartnerPortalFiscalPositionFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreateFiscalPositionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalFiscalPosition> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
