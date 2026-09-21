/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { BusinessPartnerPortalOperationType } from '@api/graphql.js';
import { BusinessPartnerPortalGetOperationTypesService } from '@app/business-partner-portal/operation-type/application/get/business-partner-portal-get-operation-types.service.js';
import { BusinessPartnerPortalOperationTypeFieldSchema } from '@app/business-partner-portal/operation-type/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetOperationTypesHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetOperationTypesService) {}

  @Format(BusinessPartnerPortalOperationTypeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalOperationType[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
