/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateOperationTypeInput,
  BusinessPartnerPortalOperationType,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateOperationTypeService } from '@app/business-partner-portal/operation-type/application/create/business-partner-portal-create-operation-type.service.js';
import { BusinessPartnerPortalFindOperationTypeByIdService } from '@app/business-partner-portal/operation-type/application/find/business-partner-portal-find-operation-type-by-id.service.js';
import { BusinessPartnerPortalOperationTypeFieldSchema } from '@app/business-partner-portal/operation-type/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateOperationTypeHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BusinessPartnerPortalCreateOperationTypeService,
    private readonly findByIdService: BusinessPartnerPortalFindOperationTypeByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.operationType.created')
  @ApplySchema({ schema: BusinessPartnerPortalOperationTypeFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreateOperationTypeInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalOperationType> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
