/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoicePosition,
  BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/find/business-partner-portal-find-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/update/business-partner-portal-update-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoicePositionFieldSchema } from '@app/business-partner-portal/purchase-invoice-position/domain/index.js';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueService } from '../custom-field-value/business-partner-portal-purchase-invoice-position-custom-field-value.service.js';

@Injectable()
export class BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoicePositionByIdService,
    private readonly customFieldValueService: BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValueService,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
  ) {}

  @EmitEvent('businessPartnerPortal.purchaseInvoicePosition.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalPurchaseInvoicePositionFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePosition> {
    const { customFieldValues, ...basePayload } = payload;
    const purchaseInvoicePosition = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!purchaseInvoicePosition) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoicePosition with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    // basePayload (customFieldValues already stripped) — the relation is
    // never a column the parent's own diff/update path should ever see.
    const dataToUpdate = Obj.diffAtomic(basePayload, purchaseInvoicePosition);
    await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      await this.updateByIdService.main(
        {
          ...dataToUpdate,
          id: payload.id,
        },
        constraint,
        txHandlerMeta,
      );
      await this.customFieldValueService.save(payload.id, customFieldValues, 'update', {
        transaction: tx,
      });
    });

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
