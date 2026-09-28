/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalFiscalPosition } from '@api/graphql.js';
import { BusinessPartnerPortalGetFiscalPositionsService } from '@app/business-partner-portal/fiscal-position/application/get/business-partner-portal-get-fiscal-positions.service.js';
import { BusinessPartnerPortalFiscalPositionFieldSchema } from '@app/business-partner-portal/fiscal-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetFiscalPositionsHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetFiscalPositionsService) {}

  @Format(BusinessPartnerPortalFiscalPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalFiscalPosition[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
