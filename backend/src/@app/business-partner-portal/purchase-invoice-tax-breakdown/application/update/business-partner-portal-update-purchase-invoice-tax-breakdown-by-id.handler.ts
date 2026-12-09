/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdown,
  BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/find/business-partner-portal-find-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/update/business-partner-portal-update-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdService,
  ) {}

  @EmitEvent('businessPartnerPortal.purchaseInvoiceTaxBreakdown.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalPurchaseInvoiceTaxBreakdownFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceTaxBreakdown> {
    const purchaseInvoiceTaxBreakdown = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!purchaseInvoiceTaxBreakdown) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceTaxBreakdown with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, purchaseInvoiceTaxBreakdown);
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
