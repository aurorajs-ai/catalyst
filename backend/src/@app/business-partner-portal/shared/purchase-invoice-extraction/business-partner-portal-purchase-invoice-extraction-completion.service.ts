import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/application/transition/business-partner-portal-transition-purchase-invoice-header.handler.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { uuid } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  type IAutomationStateMachineReader,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { BusinessPartnerPortalInvoiceOcrExtraField } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT,
  type BusinessPartnerPortalPurchaseInvoiceExtractedPayload,
} from './business-partner-portal-purchase-invoice-extracted.event.js';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

export interface BusinessPartnerPortalPurchaseInvoiceExtractionCompletionInput {
  invoiceId: string;
  /** The source document was classified DOUBTFUL: the invoice must end in review. */
  isDoubtful: boolean;
  /** `extraFields` of the OCR result. */
  extraFields: BusinessPartnerPortalInvoiceOcrExtraField[];
  /** The extra field names the key-value configuration asked the OCR to look for. */
  configuredExtraFieldNames: string[];
}

/**
 * What happens to an invoice AFTER its creation transaction has committed: the "purchase invoice
 * extracted" event is emitted and awaited (client extensions complete their fields in its
 * listeners), then the invoice moves `RECEIVED -> EXTRACTED`, the hand-over point to the
 * identification step. A doubtful document, or a listener that failed, moves it on to `IN_REVIEW`.
 *
 * The event uses `emitAsync`, not `@EmitEvent`: that decorator calls `emit`, which does not wait
 * for the listeners. A failing listener never fails this flow: the invoice is already committed,
 * so the error goes to its trace and the invoice to review instead.
 *
 * `emitAsync` settles like `Promise.all`: it rejects at the FIRST failing listener, while the
 * others may still be running. The invoice then goes to review, so no later step reads it before a
 * person looks at it.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-002
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService {
  private readonly logger = new Logger(
    BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService.name,
  );

  constructor(
    private readonly eventEmitter: EventEmitter2,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    private readonly transitionHandler: BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
  ) {}

  async main({
    invoiceId,
    isDoubtful,
    extraFields,
    configuredExtraFieldNames,
  }: BusinessPartnerPortalPurchaseInvoiceExtractionCompletionInput): Promise<void> {
    const foundNames = new Set(extraFields.map((extraField) => extraField.name));
    const payload: BusinessPartnerPortalPurchaseInvoiceExtractedPayload = {
      purchaseInvoiceHeaderId: invoiceId,
      extraFields,
      missingExtraFieldNames: configuredExtraFieldNames.filter((name) => !foundNames.has(name)),
    };

    let hasFailedHandler = false;
    try {
      await this.eventEmitter.emitAsync(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT,
        payload,
      );
    } catch (error) {
      hasFailedHandler = true;
      this.logger.error(
        `A listener of ${BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT} failed for invoice ${invoiceId}: ${(error as Error).message}`,
      );
      await this.recordHandlerError(invoiceId, error);
    }

    await this.moveTo(invoiceId, STATE.EXTRACTED);

    if (isDoubtful || hasFailedHandler) {
      await this.moveTo(invoiceId, STATE.IN_REVIEW);
    }
  }

  private async recordHandlerError(invoiceId: string, error: unknown): Promise<void> {
    await this.createTraceService.main({
      id: uuid(),
      purchaseInvoiceHeaderId: invoiceId,
      eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_HANDLER_ERROR,
      accountId: null,
      detail: {
        eventName: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT,
        error:
          error instanceof Error
            ? { name: error.name, message: error.message }
            : { name: 'Error', message: String(error) },
      },
    });
  }

  /** The system moves the invoice: automatic mode, no account, so no role is checked. */
  private async moveTo(invoiceId: string, stateCode: string): Promise<void> {
    const state = await this.stateReader.findStateByCode(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
      stateCode,
    );

    if (!state) {
      throw new Error(
        `State "${stateCode}" is not configured for purchase invoices: invoice ${invoiceId} cannot move on`,
      );
    }

    await this.transitionHandler.main({ id: invoiceId, toStateId: state.id }, undefined, {
      isAutomatic: true,
    });
  }
}
