/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import {
  BusinessPartnerPortalPaymentMode,
  BusinessPartnerPortalUpdatePaymentModeByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentModeByIdService } from '@app/business-partner-portal/payment-mode/application/find/business-partner-portal-find-payment-mode-by-id.service.js';
import { BusinessPartnerPortalUpdatePaymentModeByIdService } from '@app/business-partner-portal/payment-mode/application/update/business-partner-portal-update-payment-mode-by-id.service.js';
import { BusinessPartnerPortalPaymentModeFieldSchema } from '@app/business-partner-portal/payment-mode/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdatePaymentModeByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePaymentModeByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPaymentModeByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.paymentMode.updated')
  @ApplySchema({ schema: BusinessPartnerPortalPaymentModeFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdatePaymentModeByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentMode> {
    const paymentMode = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!paymentMode) {
      throw new NotFoundException(
        `BusinessPartnerPortalPaymentMode with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, paymentMode);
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
