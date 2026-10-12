/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the whole body. The scaffold takes a query statement
 * and returns a list of invoices; this operation takes the edited invoice (design D3) and returns
 * what the screen shows derived from it. It reads and writes nothing else: no create, update or
 * delete service and no transaction.
 */
import {
  BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput,
  BusinessPartnerPortalPurchaseInvoiceHeaderPreview,
} from '@api/graphql.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput } from '../../shared/functions/business-partner-portal-build-purchase-invoice-review-derive-input.function.js';
import { businessPartnerPortalDerivePurchaseInvoiceReview } from '../../shared/functions/business-partner-portal-derive-purchase-invoice-review.function.js';
import { BusinessPartnerPortalPurchaseInvoiceReviewContextService } from '../../shared/services/business-partner-portal-purchase-invoice-review-context.service.js';

@Injectable()
export class BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler {
  constructor(
    // Leaf import of the service: the shared barrel closes a require cycle (see the edition service).
    private readonly contextService: BusinessPartnerPortalPurchaseInvoiceReviewContextService,
  ) {}

  /**
   * Same context and same derivation call as the review save, so a previewed invoice is stored
   * exactly as shown.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-003
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-011
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-012
   */
  async main(
    payload: BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderPreview> {
    const context = await this.contextService.load(
      payload.id,
      { businessPartnerId: payload.businessPartnerId, legalEntityId: payload.legalEntityId },
      handlerMeta,
    );

    return businessPartnerPortalDerivePurchaseInvoiceReview(
      businessPartnerPortalBuildPurchaseInvoiceReviewDeriveInput({ payload, context }),
    );
  }
}
