/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalFiscalPosition,
  BusinessPartnerPortalUpdateFiscalPositionsInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetFiscalPositionsService } from '@app/business-partner-portal/fiscal-position/application/get/business-partner-portal-get-fiscal-positions.service.js';
import { BusinessPartnerPortalUpdateFiscalPositionsService } from '@app/business-partner-portal/fiscal-position/application/update/business-partner-portal-update-fiscal-positions.service.js';
import { BusinessPartnerPortalFiscalPositionFieldSchema } from '@app/business-partner-portal/fiscal-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateFiscalPositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BusinessPartnerPortalUpdateFiscalPositionsService,
    private readonly getService: BusinessPartnerPortalGetFiscalPositionsService,
  ) {}

  @EmitEvent('businessPartnerPortal.fiscalPosition.updated')
  @ApplySchema({ schema: BusinessPartnerPortalFiscalPositionFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateFiscalPositionsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalFiscalPosition[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
