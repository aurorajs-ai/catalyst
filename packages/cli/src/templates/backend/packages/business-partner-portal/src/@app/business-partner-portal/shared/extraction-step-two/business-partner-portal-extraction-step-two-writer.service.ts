import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
// Leaf paths, like the other invoice services the identification pipeline reaches: a barrel import
// would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/update/business-partner-portal-update-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { uuid, type HandlerMeta, type RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  IToolsCustomFieldValueStore,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
} from '@bridges/tools/custom-field/index.js';
import { HttpException, Inject, Injectable } from '@nestjs/common';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE } from '../purchase-invoice-extraction/business-partner-portal-purchase-invoice-custom-field-entity-type.constant.js';
import { BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError } from './business-partner-portal-extraction-step-two-custom-values-rejected.error.js';
import type { BusinessPartnerPortalExtractionStepTwoEvaluatedAction } from './business-partner-portal-extraction-step-two-reconciliation-actions.types.js';
import type { BusinessPartnerPortalExtractionStepTwoReconciliation } from './business-partner-portal-extraction-step-two-reconciliation.types.js';
import type {
  BusinessPartnerPortalExtractionStepTwoReader,
  BusinessPartnerPortalExtractionStepTwoReconciledValue,
} from './business-partner-portal-extraction-step-two.types.js';

const ENTITY_TYPE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE;

/** What the run that is being written asked the model and what the model answered about the figures. */
export interface BusinessPartnerPortalExtractionStepTwoRun {
  reader: BusinessPartnerPortalExtractionStepTwoReader;
  /** True when the model was asked for at least one profile field: only then is there a FIELDS_READ trace. */
  hasRequestedFields: boolean;
  /** The reconciliation of a doubtful invoice, with the outcome the code gave each action; null when none was made. */
  reconciled: {
    reconciled: boolean;
    humanReviewReason: string | null;
    values: Record<string, BusinessPartnerPortalExtractionStepTwoReconciledValue>;
    actions: BusinessPartnerPortalExtractionStepTwoEvaluatedAction[];
  } | null;
}

/**
 * Applies a step 2 run on the transaction of the caller: the replaced columns (through the
 * generated update services, which compute the delta), the replaced custom values (through the
 * value store), the snapshot (which also carries the step 2 record) and the traces
 * (`EXTRACTION_STEP_TWO_FIELDS_READ` when fields were requested, `EXTRACTION_STEP_TWO_RECONCILED`
 * when the figures were reconciled) commit together or not at all. The worker passes the transaction
 * of the move, so the writes and the move share one fate. The traces are written last, so they only
 * ever describe what was kept.
 *
 * The value store validates the RESULTING state of every custom field on each write: it rejects the
 * whole write when another definition marked required is still empty. That 4xx rejection (a
 * validation, not an infrastructure failure) is raised as
 * `BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError`, which rolls the column
 * replacements and the move back too, so nothing half-applied remains and no trace claims otherwise; the job
 * then sends the invoice to review. Any other failure (database, network, a 5xx) propagates
 * untouched and the job retries it.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-017
 */
@Injectable()
export class BusinessPartnerPortalExtractionStepTwoWriterService {
  constructor(
    private readonly updateHeaderService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    private readonly updatePositionService: BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService,
    @Inject(TOOLS_CUSTOM_FIELD_VALUE_STORE)
    private readonly customFieldValues: IToolsCustomFieldValueStore,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
  ) {}

  async main(
    invoiceId: string,
    reconciliation: BusinessPartnerPortalExtractionStepTwoReconciliation,
    handlerMeta: HandlerMeta,
    run: BusinessPartnerPortalExtractionStepTwoRun,
  ): Promise<void> {
    const repositoryOptions: RepositoryOptions = handlerMeta.repositoryOptions!;
    const { writes, snapshot, entries, droppedLines } = reconciliation;

    // The snapshot is written on every run: it carries the step 2 record (the fields requested and
    // whether the figures were reconciled). The update service writes only what changed.
    if (Object.keys(writes.header.fixed).length > 0 || snapshot) {
      // `Object.assign`: the values are typed by the pure reconciliation (a number for a number
      // column, a `YYYY-MM-DD` text for a date), which no static type can express by code.
      const payload = Object.assign(
        { id: invoiceId },
        writes.header.fixed,
        snapshot ? { extractedData: snapshot } : {},
      );
      await this.updateHeaderService.main(payload, undefined, handlerMeta);
    }

    for (const position of writes.positions) {
      if (Object.keys(position.fixed).length > 0) {
        await this.updatePositionService.main(
          Object.assign({ id: position.positionId }, position.fixed),
          undefined,
          handlerMeta,
        );
      }
    }

    if (Object.keys(writes.header.custom).length > 0) {
      await this.saveCustomValues(
        ENTITY_TYPE.HEADER,
        invoiceId,
        writes.header.custom,
        repositoryOptions,
      );
    }

    for (const position of writes.positions) {
      if (Object.keys(position.custom).length > 0) {
        await this.saveCustomValues(
          ENTITY_TYPE.POSITION,
          position.positionId,
          position.custom,
          repositoryOptions,
        );
      }
    }

    if (run.hasRequestedFields) {
      await this.createTraceService.main(
        {
          id: uuid(),
          purchaseInvoiceHeaderId: invoiceId,
          eventType:
            BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_STEP_TWO_FIELDS_READ,
          accountId: null,
          detail: { ...run.reader, fields: entries, droppedLines },
        },
        handlerMeta,
      );
    }

    if (run.reconciled) {
      await this.createTraceService.main(
        {
          id: uuid(),
          purchaseInvoiceHeaderId: invoiceId,
          eventType:
            BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_STEP_TWO_RECONCILED,
          accountId: null,
          detail: { ...run.reader, ...run.reconciled },
        },
        handlerMeta,
      );
    }
  }

  private async saveCustomValues(
    entityType: string,
    itemId: string,
    values: Record<string, unknown>,
    repositoryOptions: RepositoryOptions,
  ): Promise<void> {
    try {
      await this.customFieldValues.saveByKey(entityType, itemId, values, repositoryOptions);
    } catch (error) {
      if (isValidationRejection(error)) {
        throw new BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError(error.message, {
          cause: error,
        });
      }

      throw error;
    }
  }
}

// The value store answers a validation failure with a 4xx HTTP exception (400 a wrong or missing
// value, 404 an unknown key); a 5xx or a plain error is an infrastructure failure.
function isValidationRejection(error: unknown): error is HttpException {
  return error instanceof HttpException && error.getStatus() >= 400 && error.getStatus() < 500;
}
