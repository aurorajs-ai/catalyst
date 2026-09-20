/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import {
  BusinessPartnerPortalPaymentCollectionMode,
  BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentCollectionModeByIdService } from '@app/business-partner-portal/payment-collection-mode/application/find/business-partner-portal-find-payment-collection-mode-by-id.service.js';
import { BusinessPartnerPortalUpdatePaymentCollectionModeByIdService } from '@app/business-partner-portal/payment-collection-mode/application/update/business-partner-portal-update-payment-collection-mode-by-id.service.js';
import { BusinessPartnerPortalPaymentCollectionModeFieldSchema } from '@app/business-partner-portal/payment-collection-mode/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdatePaymentCollectionModeByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePaymentCollectionModeByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPaymentCollectionModeByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.paymentCollectionMode.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalPaymentCollectionModeFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentCollectionMode> {
    const paymentCollectionMode = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!paymentCollectionMode) {
      throw new NotFoundException(
        `BusinessPartnerPortalPaymentCollectionMode with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, paymentCollectionMode);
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
