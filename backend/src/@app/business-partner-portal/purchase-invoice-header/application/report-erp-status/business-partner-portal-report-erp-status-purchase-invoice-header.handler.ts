/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the scaffold reuses the update payload and the
 * generic update flow; this handler takes `{ id, code }` and delegates to the ERP status reporter.
 */
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterService,
  type BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterResult,
} from '../../shared/services/business-partner-portal-purchase-invoice-header-erp-status-reporter.service.js';

export interface BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderPayload {
  id: string;
  code: string;
}

/**
 * SAP reports the accounting state of a sent invoice. The machine runs in MANUAL mode with the
 * account that called (never read from the payload), so the roles assigned to the transition
 * decide who may report; the history keeps the account.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-066
 */
@Injectable()
export class BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderHandler {
  constructor(
    private readonly reporter: BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterService,
  ) {}

  // Not decorated with @ApplySchema: the payload is `{ id, code }`, and `erpStatusId` is readOnly,
  // which the pipeline would reject.
  async main(
    payload: BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderPayload,
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderErpStatusReporterResult> {
    return await this.reporter.main({
      invoiceId: payload.id,
      code: payload.code,
      account: handlerMeta?.currentAccount ?? null,
      handlerMeta,
    });
  }
}
