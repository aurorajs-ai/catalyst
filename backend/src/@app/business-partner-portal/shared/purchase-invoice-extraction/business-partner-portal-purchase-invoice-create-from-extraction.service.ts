import type { BusinessPartnerPortalUpdateSupplierDocumentByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceHeaderService } from '@app/business-partner-portal/purchase-invoice-header/application/create/business-partner-portal-create-purchase-invoice-header.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/create/business-partner-portal-create-purchase-invoice-position-tax.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionService } from '@app/business-partner-portal/purchase-invoice-position/application/create/business-partner-portal-create-purchase-invoice-position.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/create/business-partner-portal-create-purchase-invoice-tax-breakdown.service.js';
import { BusinessPartnerPortalUpdateSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.service.js';
import {
  DRIZZLE_CONNECTION,
  HandlerMeta,
  uuid,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
  type IAutomationStateMachineTransitioner,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable } from '@nestjs/common';
import type { BusinessPartnerPortalInvoiceOcrResult } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import { businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice } from './business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.js';

export interface BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionInput {
  documentId: string;
  /** The legal entity the document was received for; copied to the invoice when it has one. */
  legalEntityId: string | null;
  /** What the extraction decided about the document, written together with the invoice link. */
  documentOutcome: Omit<BusinessPartnerPortalUpdateSupplierDocumentByIdInput, 'id'>;
  result: BusinessPartnerPortalInvoiceOcrResult;
}

/**
 * Creates the purchase invoice of an extracted supplier document: header, positions with their
 * read taxes, tax breakdown and the 1:1 link on the document, in ONE database transaction together
 * with the outcome of the document itself. When any write fails nothing is kept, the error reaches
 * the extraction job and its retry repeats the OCR.
 *
 * The invoice is born in the initial state of its state machine (`RECEIVED`), entered as the
 * system. The internal `invoiceNumber` is not set here: a database trigger generates it
 * (BR-BPP-PURCHASE-INVOICE-HEADER-001).
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-012
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionService {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleDatabaseLike,
    @Inject(AUTOMATION_STATE_MACHINE_TRANSITIONER)
    private readonly transitioner: IAutomationStateMachineTransitioner,
    private readonly createHeaderService: BusinessPartnerPortalCreatePurchaseInvoiceHeaderService,
    private readonly createPositionService: BusinessPartnerPortalCreatePurchaseInvoicePositionService,
    private readonly createPositionTaxService: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService,
    private readonly createTaxBreakdownService: BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownService,
    private readonly updateDocumentService: BusinessPartnerPortalUpdateSupplierDocumentByIdService,
  ) {}

  /** Returns the id of the invoice that was created and committed. */
  async main({
    documentId,
    legalEntityId,
    documentOutcome,
    result,
  }: BusinessPartnerPortalPurchaseInvoiceCreateFromExtractionInput): Promise<string> {
    const invoiceId = uuid();
    const mapped = businessPartnerPortalMapInvoiceOcrResultToPurchaseInvoice(result, {
      legalEntityId,
    });

    await this.db.transaction(async (tx) => {
      const txMeta: HandlerMeta = { repositoryOptions: { transaction: tx } };

      // `enter` runs first, so a rejected entry leaves no invoice row behind.
      const initialState = await this.transitioner.enter(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
        invoiceId,
        null,
        txMeta.repositoryOptions!,
      );

      await this.createHeaderService.main(
        { ...mapped.header, id: invoiceId, stateId: initialState.id },
        txMeta,
      );

      // Sequential: the insert order is the position order.
      for (const { position, taxes } of mapped.positions) {
        const positionId = uuid();
        await this.createPositionService.main(
          { ...position, id: positionId, purchaseInvoiceHeaderId: invoiceId },
          txMeta,
        );

        for (const tax of taxes) {
          await this.createPositionTaxService.main(
            { ...tax, id: uuid(), purchaseInvoicePositionId: positionId },
            txMeta,
          );
        }
      }

      for (const breakdown of mapped.taxBreakdowns) {
        await this.createTaxBreakdownService.main(
          { ...breakdown, id: uuid(), purchaseInvoiceHeaderId: invoiceId },
          txMeta,
        );
      }

      await this.updateDocumentService.main(
        { ...documentOutcome, id: documentId, purchaseInvoiceHeaderId: invoiceId },
        undefined,
        txMeta,
      );
    });

    return invoiceId;
  }
}
