/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentCollectionMode } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePaymentCollectionModeByIdService } from '@app/business-partner-portal/payment-collection-mode/application/delete/business-partner-portal-delete-payment-collection-mode-by-id.service.js';
import { BusinessPartnerPortalFindPaymentCollectionModeByIdService } from '@app/business-partner-portal/payment-collection-mode/application/find/business-partner-portal-find-payment-collection-mode-by-id.service.js';
import { BusinessPartnerPortalPaymentCollectionModeFieldSchema } from '@app/business-partner-portal/payment-collection-mode/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeletePaymentCollectionModeByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BusinessPartnerPortalDeletePaymentCollectionModeByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPaymentCollectionModeByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.paymentCollectionMode.deleted')
  @Format(BusinessPartnerPortalPaymentCollectionModeFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPaymentCollectionMode> {
    const paymentCollectionMode = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!paymentCollectionMode) {
      throw new NotFoundException(
        `BusinessPartnerPortalPaymentCollectionMode with id: ${id}, not found`,
      );
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return paymentCollectionMode;
  }
}
