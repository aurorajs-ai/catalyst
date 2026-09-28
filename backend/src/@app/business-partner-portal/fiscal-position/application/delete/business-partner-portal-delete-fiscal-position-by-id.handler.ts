/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalFiscalPosition } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteFiscalPositionByIdService } from '@app/business-partner-portal/fiscal-position/application/delete/business-partner-portal-delete-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalFindFiscalPositionByIdService } from '@app/business-partner-portal/fiscal-position/application/find/business-partner-portal-find-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalFiscalPositionFieldSchema } from '@app/business-partner-portal/fiscal-position/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteFiscalPositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteFiscalPositionByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindFiscalPositionByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.fiscalPosition.deleted')
  @Format(BusinessPartnerPortalFiscalPositionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalFiscalPosition> {
    const fiscalPosition = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!fiscalPosition) {
      throw new NotFoundException(`BusinessPartnerPortalFiscalPosition with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return fiscalPosition;
  }
}
