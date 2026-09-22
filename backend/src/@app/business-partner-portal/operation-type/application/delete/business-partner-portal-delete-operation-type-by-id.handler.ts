/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { BusinessPartnerPortalOperationType } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteOperationTypeByIdService } from '@app/business-partner-portal/operation-type/application/delete/business-partner-portal-delete-operation-type-by-id.service.js';
import { BusinessPartnerPortalFindOperationTypeByIdService } from '@app/business-partner-portal/operation-type/application/find/business-partner-portal-find-operation-type-by-id.service.js';
import { BusinessPartnerPortalOperationTypeFieldSchema } from '@app/business-partner-portal/operation-type/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteOperationTypeByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeleteOperationTypeByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindOperationTypeByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.operationType.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return operationType;
  }
}
