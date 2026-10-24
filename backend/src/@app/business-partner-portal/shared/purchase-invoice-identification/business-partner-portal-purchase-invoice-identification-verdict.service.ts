import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import type { BusinessPartnerPortalPurchaseInvoiceIssueChange } from '@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-apply-purchase-invoice-issue-changes.function.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE,
  type BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import {
  DRIZZLE_CONNECTION,
  HandlerMeta,
  uuid,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import type { BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome } from './business-partner-portal-purchase-invoice-identification.types.js';

const OWNED_ISSUES: readonly BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode[] = [
  ISSUE.WITHOUT_SUPPLIER,
  ISSUE.SEVERAL_SUPPLIERS,
  ISSUE.SUPPLIER_TIN_MISMATCH,
  ISSUE.CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY,
];

/**
 * Step two of the identification: turns the outcome of the resolve step into the identification
 * issues the invoice holds. It owns four of them and reports each one as found or not found; it
 * neither moves the invoice nor sends a notice: `PROCESSING` decides the exit from every check.
 *
 * `SUPPLIER_TIN_MISMATCH` never comes with `WITHOUT_SUPPLIER`: a PORTAL supplier whose tin
 * contradicts the CIF read is not assigned, but the CIF read is searched among the suppliers, so the
 * mismatch stays only when none matches (no issue besides the mismatch) or several do (together with
 * `SEVERAL_SUPPLIERS`). The trace lines record the
 * CIFs the evaluation read, so they are written first and stay true whatever happens next.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-043
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-041
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleDatabaseLike,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
  ) {}

  async main({
    invoiceId,
    supplier,
    legalEntity,
  }: BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome): Promise<BusinessPartnerPortalPurchaseInvoiceIssueChange> {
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

    const found = new Set<BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode>();

    if (supplier.status === 'NOT_FOUND') found.add(ISSUE.WITHOUT_SUPPLIER);
    if (supplier.status === 'SEVERAL') found.add(ISSUE.SEVERAL_SUPPLIERS);
    if (supplier.tinMismatch) found.add(ISSUE.SUPPLIER_TIN_MISMATCH);
    if (legalEntity.status === 'WITHOUT_LEGAL_ENTITY') {
      found.add(ISSUE.CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY);
    }

    return {
      set: OWNED_ISSUES.filter((code) => found.has(code)),
      clear: OWNED_ISSUES.filter((code) => !found.has(code)),
    };
  }
}
