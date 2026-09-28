/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalFiscalPosition } from '@api/graphql.js';
import { BusinessPartnerPortalFindFiscalPositionByIdService } from '@app/business-partner-portal/fiscal-position/application/find/business-partner-portal-find-fiscal-position-by-id.service.js';
import { BusinessPartnerPortalFiscalPositionFieldSchema } from '@app/business-partner-portal/fiscal-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindFiscalPositionByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindFiscalPositionByIdService,
  ) {}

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

    return fiscalPosition;
  }
}
