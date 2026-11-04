import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { uuid } from '@aurorajs.dev/core-back';
import {
  IToolsCustomFieldDefinitionReader,
  IToolsCustomFieldValueStore,
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { BusinessPartnerPortalInvoiceOcrExtraField } from '../invoice-ocr/business-partner-portal-invoice-ocr.types.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN } from '../purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE } from './business-partner-portal-purchase-invoice-custom-field-entity-type.constant.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT,
  type BusinessPartnerPortalPurchaseInvoiceExtractedPayload,
} from './business-partner-portal-purchase-invoice-extracted.event.js';
import { BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService } from './business-partner-portal-purchase-invoice-extraction-routing.service.js';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

export interface BusinessPartnerPortalPurchaseInvoiceExtractionCompletionInput {
  invoiceId: string;
  /** The source document was classified DOUBTFUL: the routing decides on the supplier. */
  isDoubtful: boolean;
  /** `extraFields` of the OCR result. */
  extraFields: BusinessPartnerPortalInvoiceOcrExtraField[];
  /** The extra field names the OCR was asked to look for: the keys of the active custom field definitions. */
  configuredExtraFieldNames: string[];
}

/**
 * What happens to an invoice AFTER its creation transaction has committed: the extracted values
 * that are the key of an active HEADER custom field definition are saved first (the store opens its
 * own transaction), so the listeners and the rules evaluation of the identification find them; then
 * the "purchase invoice extracted" event is emitted and awaited (client extensions complete their fields in its
 * listeners). A failed save or listener moves the invoice from `RECEIVED` to `IN_REVIEW` with
 * `EXTRACTION_FAILED` (plus `DOUBTFUL_DOCUMENT` when the document was doubtful). Otherwise the routing
 * identifies the supplier and moves to `EXTENDING` when step 2 is needed or to `EXTRACTED`; a doubtful
 * document whose supplier is not concluded goes to `IN_REVIEW` with `DOUBTFUL_DOCUMENT` instead.
 *
 * Every listener of the event is invoked and awaited with `Promise.allSettled`, not `emitAsync`
 * (which rejects at the FIRST failing listener while the others still run, so the flow would
 * advance early and only one error would reach the trace) and not `@EmitEvent` (which calls `emit`
 * and does not wait). A failing listener never fails this flow: the invoice is already committed,
 * so each error goes to its trace and the invoice to review instead. Extensions register with
 * `BusinessPartnerPortalOnPurchaseInvoiceExtracted`, which disables Nest's error suppression.
 * A value the store rejects (a text that is not a number, an option id the OCR cannot know) is
 * handled like a failing listener: traced, and the invoice goes to review. The values of the
 * POSITION definitions are not saved here: a line value is the extension's job (PRD F5).
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-060
 * @rule BR-BPP-SUPPLIER-DOCUMENT-024
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService {
  private readonly logger = new Logger(
    BusinessPartnerPortalPurchaseInvoiceExtractionCompletionService.name,
  );

  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    private readonly routingService: BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService,
    @Inject(TOOLS_CUSTOM_FIELD_DEFINITION_READER)
    private readonly customFieldDefinitions: IToolsCustomFieldDefinitionReader,
    @Inject(TOOLS_CUSTOM_FIELD_VALUE_STORE)
    private readonly customFieldValues: IToolsCustomFieldValueStore,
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

    const persistFailure = await this.persistHeaderValues(invoiceId, extraFields);

    const listeners = this.eventEmitter.listeners(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT,
    );
    const outcomes = await Promise.allSettled(listeners.map(async (listener) => listener(payload)));
    const failures = outcomes.filter(
      (outcome): outcome is PromiseRejectedResult => outcome.status === 'rejected',
    );

    if (persistFailure) {
      this.logger.error(
        `Saving the custom field values of invoice ${invoiceId} failed: ${persistFailure.message}`,
      );
      await this.recordHandlerError(invoiceId, persistFailure.error, 'CUSTOM_FIELD_VALUES');
    }

    for (const { reason } of failures) {
      this.logger.error(
        `A listener of ${BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT} failed for invoice ${invoiceId}: ${reason instanceof Error ? reason.message : String(reason)}`,
      );
      await this.recordHandlerError(invoiceId, reason);
    }

    // The system moves the invoice: the mover runs the automatic mode, so no role is checked.
    // Only a person can clear these two issues, so they are written in the move itself.
    if (persistFailure || failures.length > 0) {
      await this.stateMover.moveTo(invoiceId, STATE.IN_REVIEW, undefined, undefined, {
        invoiceChanges: {
          issues: [...(isDoubtful ? [ISSUE.DOUBTFUL_DOCUMENT] : []), ISSUE.EXTRACTION_FAILED],
        },
      });
      return;
    }

    // Identifies, decides step 2 and moves to EXTENDING or EXTRACTED; a doubtful document without
    // a concluded supplier goes to IN_REVIEW instead.
    await this.routingService.main({
      invoiceId,
      fromStateCode: STATE.RECEIVED,
      origin: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.IDENTIFICATION,
      isDoubtful,
    });
  }

  /**
   * Saves, by key, the extracted values that belong to an ACTIVE header definition. Returns the
   * failure instead of throwing: the invoice is already committed, so the flow goes on and sends it
   * to review, as it does for a failing listener.
   */
  private async persistHeaderValues(
    invoiceId: string,
    extraFields: BusinessPartnerPortalInvoiceOcrExtraField[],
  ): Promise<{ error: unknown; message: string } | null> {
    const entityType = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE.HEADER;

    try {
      const definitions = await this.customFieldDefinitions.listActiveDefinitions(entityType);
      const keys = new Set(definitions.map((definition) => definition.key));
      const values: Record<string, string> = {};

      for (const { name, value } of extraFields) {
        // A blank text is "not found": a NUMBER definition would store 0 for it.
        if (keys.has(name) && !(name in values) && value.trim() !== '') values[name] = value;
      }

      if (Object.keys(values).length > 0) {
        await this.customFieldValues.saveByKey(entityType, invoiceId, values);
      }

      return null;
    } catch (error) {
      return { error, message: error instanceof Error ? error.message : String(error) };
    }
  }

  private async recordHandlerError(
    invoiceId: string,
    error: unknown,
    step?: string,
  ): Promise<void> {
    await this.createTraceService.main({
      id: uuid(),
      purchaseInvoiceHeaderId: invoiceId,
      eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_HANDLER_ERROR,
      accountId: null,
      detail: {
        eventName: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_EXTRACTED_EVENT,
        // Set when the failing part is not a listener of the event.
        ...(step ? { step } : {}),
        error:
          error instanceof Error
            ? { name: error.name, message: error.message }
            : { name: 'Error', message: String(error) },
      },
    });
  }
}
