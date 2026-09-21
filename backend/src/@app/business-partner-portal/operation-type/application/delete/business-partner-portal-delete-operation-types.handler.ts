/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { BusinessPartnerPortalOperationType } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteOperationTypesService } from '@app/business-partner-portal/operation-type/application/delete/business-partner-portal-delete-operation-types.service.js';
import { BusinessPartnerPortalGetOperationTypesService } from '@app/business-partner-portal/operation-type/application/get/business-partner-portal-get-operation-types.service.js';
import { BusinessPartnerPortalOperationTypeFieldSchema } from '@app/business-partner-portal/operation-type/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteOperationTypesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BusinessPartnerPortalDeleteOperationTypesService,
    private readonly getService: BusinessPartnerPortalGetOperationTypesService,
  ) {}

  @EmitEvent('businessPartnerPortal.operationType.deleted')
  @Format(BusinessPartnerPortalOperationTypeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalOperationType[]> {
    const operationTypes = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return operationTypes;
  }
}
