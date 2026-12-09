/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import {
  BusinessPartnerPortalPartnerPaymentMethod,
  BusinessPartnerPortalUpdatePartnerPaymentMethodByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPartnerPaymentMethodByIdService } from '@app/business-partner-portal/partner-payment-method/application/find/business-partner-portal-find-partner-payment-method-by-id.service.js';
import { BusinessPartnerPortalUpdatePartnerPaymentMethodByIdService } from '@app/business-partner-portal/partner-payment-method/application/update/business-partner-portal-update-partner-payment-method-by-id.service.js';
import { BusinessPartnerPortalPartnerPaymentMethodFieldSchema } from '@app/business-partner-portal/partner-payment-method/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdatePartnerPaymentMethodByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePartnerPaymentMethodByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPartnerPaymentMethodByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.partnerPaymentMethod.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalPartnerPaymentMethodFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdatePartnerPaymentMethodByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerPaymentMethod> {
    const partnerPaymentMethod = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!partnerPaymentMethod) {
      throw new NotFoundException(
        `BusinessPartnerPortalPartnerPaymentMethod with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, partnerPaymentMethod);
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
