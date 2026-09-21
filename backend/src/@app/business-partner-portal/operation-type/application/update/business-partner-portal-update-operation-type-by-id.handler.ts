/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import {
  BusinessPartnerPortalOperationType,
  BusinessPartnerPortalUpdateOperationTypeByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindOperationTypeByIdService } from '@app/business-partner-portal/operation-type/application/find/business-partner-portal-find-operation-type-by-id.service.js';
import { BusinessPartnerPortalUpdateOperationTypeByIdService } from '@app/business-partner-portal/operation-type/application/update/business-partner-portal-update-operation-type-by-id.service.js';
import { BusinessPartnerPortalOperationTypeFieldSchema } from '@app/business-partner-portal/operation-type/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateOperationTypeByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateOperationTypeByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindOperationTypeByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.operationType.updated')
  @ApplySchema({ schema: BusinessPartnerPortalOperationTypeFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateOperationTypeByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalOperationType> {
    const operationType = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!operationType) {
      throw new NotFoundException(
        `BusinessPartnerPortalOperationType with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, operationType);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
