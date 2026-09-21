/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { BusinessPartnerPortalOperationType } from '@api/graphql.js';
import { BusinessPartnerPortalFindOperationTypeByIdService } from '@app/business-partner-portal/operation-type/application/find/business-partner-portal-find-operation-type-by-id.service.js';
import { BusinessPartnerPortalOperationTypeFieldSchema } from '@app/business-partner-portal/operation-type/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindOperationTypeByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindOperationTypeByIdService,
  ) {}

  @Format(BusinessPartnerPortalOperationTypeFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalOperationType> {
    const operationType = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!operationType) {
      throw new NotFoundException(`BusinessPartnerPortalOperationType with id: ${id}, not found`);
    }

    return operationType;
  }
}
