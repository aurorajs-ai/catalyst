import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/services/business-partner-portal-notice-notification.service.js';
import {
  DRIZZLE_CONNECTION,
  HandlerMeta,
  uuid,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import type { BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome } from './business-partner-portal-purchase-invoice-identification.types.js';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

/**
 * Step two of the identification: acts on the outcome of the resolve step. A missing supplier blocks
 * the invoice and wins over everything else; several suppliers or a customer CIF without legal
 * entity send it to review; otherwise it stays in `EXTRACTED`.
 *
 * The trace lines record what the evaluation saw, so they are written first and stay true even when
 * the move then fails. Notices go out only after the move has committed, and only when the invoice
 * has a legal entity. `INVOICE_IN_REVIEW` is not sent here: entering `IN_REVIEW` sends it.
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleDatabaseLike,
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly noticeService: BusinessPartnerPortalNoticeNotificationService,
  ) {}

  async main({
    invoiceId,
    legalEntityId,
    supplier,
    legalEntity,
  }: BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome): Promise<void> {
    const invoice = await this.findInvoiceService.main(invoiceId);
    const traceEventTypes = BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum;

    const traces: Array<{
      eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum;
      detail: Record<string, string | null>;
    }> = [];

    if (legalEntity.status === 'WITHOUT_LEGAL_ENTITY') {
      traces.push({
        eventType: traceEventTypes.CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY,
        detail: { readTin: legalEntity.readTin },
      });
    }
    if (supplier.tinMismatch) {
      traces.push({
        eventType: traceEventTypes.SUPPLIER_TIN_MISMATCH,
        detail: {
          readTin: supplier.tinMismatch.readTin,
          supplierTin: supplier.tinMismatch.supplierTin,
        },
      });
    }

    if (traces.length > 0) {
      await this.db.transaction(async (tx) => {
        const txHandlerMeta: HandlerMeta = { repositoryOptions: { transaction: tx } };

        for (const trace of traces) {
          await this.createTraceService.main(
            { id: uuid(), purchaseInvoiceHeaderId: invoiceId, accountId: null, ...trace },
            txHandlerMeta,
          );
        }
      });
    }

    if (supplier.status === 'NOT_FOUND') {
      await this.stateMover.moveTo(invoiceId, STATE.BLOCKED_WITHOUT_SUPPLIER);
    } else if (supplier.status === 'SEVERAL' || legalEntity.status === 'WITHOUT_LEGAL_ENTITY') {
      await this.stateMover.moveTo(invoiceId, STATE.IN_REVIEW);
    }

    if (!legalEntityId) return;

    const noticeInvoice = {
      invoiceNumber: invoice.invoiceNumber,
      supplierLegalName: invoice.supplierLegalName ?? null,
      supplierTin: invoice.supplierTin ?? null,
      invoiceDate: invoice.invoiceDate ?? null,
      totalAmount: invoice.totalAmount,
      currencyCode: invoice.currencyCode ?? null,
    };

    if (supplier.tinMismatch) {
      await this.noticeService.notify({
        legalEntityId,
        noticeType: 'SUPPLIER_TIN_MISMATCH',
        invoice: noticeInvoice,
      });
    }
    if (supplier.status === 'NOT_FOUND') {
      await this.noticeService.notify({
        legalEntityId,
        noticeType: 'BLOCKED_WITHOUT_SUPPLIER',
        invoice: noticeInvoice,
      });
    }
  }
}
