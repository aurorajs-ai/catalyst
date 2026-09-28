/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalFiscalPosition } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteFiscalPositionsService } from '@app/business-partner-portal/fiscal-position/application/delete/business-partner-portal-delete-fiscal-positions.service.js';
import { BusinessPartnerPortalGetFiscalPositionsService } from '@app/business-partner-portal/fiscal-position/application/get/business-partner-portal-get-fiscal-positions.service.js';
import { BusinessPartnerPortalFiscalPositionFieldSchema } from '@app/business-partner-portal/fiscal-position/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteFiscalPositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BusinessPartnerPortalDeleteFiscalPositionsService,
    private readonly getService: BusinessPartnerPortalGetFiscalPositionsService,
  ) {}

  @EmitEvent('businessPartnerPortal.fiscalPosition.deleted')
  @Format(BusinessPartnerPortalFiscalPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalFiscalPosition[]> {
    const fiscalPositions = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return fiscalPositions;
  }
}
