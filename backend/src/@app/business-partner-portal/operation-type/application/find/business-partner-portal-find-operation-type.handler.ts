/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { BusinessPartnerPortalOperationType } from '@api/graphql.js';
import { BusinessPartnerPortalFindOperationTypeService } from '@app/business-partner-portal/operation-type/application/find/business-partner-portal-find-operation-type.service.js';
import { BusinessPartnerPortalOperationTypeFieldSchema } from '@app/business-partner-portal/operation-type/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindOperationTypeHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindOperationTypeService) {}

  @Format(BusinessPartnerPortalOperationTypeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalOperationType> {
    const operationType = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!operationType) {
      throw new NotFoundException(`BusinessPartnerPortalOperationType not found`);
    }

    return operationType;
  }
}
