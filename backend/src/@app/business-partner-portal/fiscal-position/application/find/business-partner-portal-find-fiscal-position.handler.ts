/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalFiscalPosition } from '@api/graphql.js';
import { BusinessPartnerPortalFindFiscalPositionService } from '@app/business-partner-portal/fiscal-position/application/find/business-partner-portal-find-fiscal-position.service.js';
import { BusinessPartnerPortalFiscalPositionFieldSchema } from '@app/business-partner-portal/fiscal-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindFiscalPositionHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindFiscalPositionService) {}

  @Format(BusinessPartnerPortalFiscalPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalFiscalPosition> {
    const fiscalPosition = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!fiscalPosition) {
      throw new NotFoundException(`BusinessPartnerPortalFiscalPosition not found`);
    }

    return fiscalPosition;
  }
}
