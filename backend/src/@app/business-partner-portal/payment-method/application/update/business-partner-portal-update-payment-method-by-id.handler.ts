/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import {
  BusinessPartnerPortalPaymentMethod,
  BusinessPartnerPortalUpdatePaymentMethodByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentMethodByIdService } from '@app/business-partner-portal/payment-method/application/find/business-partner-portal-find-payment-method-by-id.service.js';
import { BusinessPartnerPortalUpdatePaymentMethodByIdService } from '@app/business-partner-portal/payment-method/application/update/business-partner-portal-update-payment-method-by-id.service.js';
import { BusinessPartnerPortalPaymentMethodFieldSchema } from '@app/business-partner-portal/payment-method/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdatePaymentMethodByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePaymentMethodByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPaymentMethodByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.paymentMethod.updated')
  @ApplySchema({ schema: BusinessPartnerPortalPaymentMethodFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdatePaymentMethodByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentMethod> {
    const paymentMethod = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!paymentMethod) {
      throw new NotFoundException(
        `BusinessPartnerPortalPaymentMethod with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, paymentMethod);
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
