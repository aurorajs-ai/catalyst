/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import {
  BusinessPartnerPortalOperationType,
  BusinessPartnerPortalUpdateOperationTypesInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetOperationTypesService } from '@app/business-partner-portal/operation-type/application/get/business-partner-portal-get-operation-types.service.js';
import { BusinessPartnerPortalUpdateOperationTypesService } from '@app/business-partner-portal/operation-type/application/update/business-partner-portal-update-operation-types.service.js';
import { BusinessPartnerPortalOperationTypeFieldSchema } from '@app/business-partner-portal/operation-type/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateOperationTypesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BusinessPartnerPortalUpdateOperationTypesService,
    private readonly getService: BusinessPartnerPortalGetOperationTypesService,
  ) {}

  @EmitEvent('businessPartnerPortal.operationType.updated')
  @ApplySchema({ schema: BusinessPartnerPortalOperationTypeFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateOperationTypesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalOperationType[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
