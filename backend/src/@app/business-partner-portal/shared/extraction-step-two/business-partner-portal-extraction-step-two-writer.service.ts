import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
// Leaf paths, like the other invoice services the identification pipeline reaches: a barrel import
// would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/create/business-partner-portal-create-purchase-invoice-position-tax.service.js';
import { BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/delete/business-partner-portal-delete-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/update/business-partner-portal-update-purchase-invoice-position-tax-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService } from '@app/business-partner-portal/purchase-invoice-position/application/update/business-partner-portal-update-purchase-invoice-position-by-id.service.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/delete/business-partner-portal-delete-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/update/business-partner-portal-update-purchase-invoice-tax-breakdown-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { uuid, type HandlerMeta, type RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  IToolsCustomFieldValueStore,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
} from '@bridges/tools/custom-field/index.js';
import { HttpException, Inject, Injectable } from '@nestjs/common';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE } from '../purchase-invoice-extraction/business-partner-portal-purchase-invoice-custom-field-entity-type.constant.js';
import type {
  BusinessPartnerPortalDoubtReason,
  BusinessPartnerPortalDoubtReview,
} from './business-partner-portal-extraction-doubt.types.js';
import { BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError } from './business-partner-portal-extraction-step-two-custom-values-rejected.error.js';
import type {
  BusinessPartnerPortalExtractionStepTwoLineTaxWrite,
  BusinessPartnerPortalExtractionStepTwoTaxBreakdownRemoval,
} from './business-partner-portal-extraction-step-two-line-tax.types.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_OUTCOME,
  type BusinessPartnerPortalExtractionStepTwoReconciliation,
} from './business-partner-portal-extraction-step-two-reconciliation.types.js';

const ENTITY_TYPE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE;

/**
 * What the step 2 call did besides replacing values. `review` is the doubt review with the actions
 * whose operation the code rejected (`rejected`); `isSnapshotChanged` is true once the model was
 * called, because the snapshot then holds its reading.
 */
export interface BusinessPartnerPortalExtractionStepTwoRecord {
  review:
    | (BusinessPartnerPortalDoubtReview & {
        rejected: BusinessPartnerPortalDoubtReason[];
      })
    | null;
  isSnapshotChanged: boolean;
  /** What an applied line tax correction set writes on the positions; absent or empty when none. */
  lineTaxWrites?: BusinessPartnerPortalExtractionStepTwoLineTaxWrite[];
  /** The tax breakdown rows an accepted removal deletes; absent or empty when none. */
  taxBreakdownRemovals?: BusinessPartnerPortalExtractionStepTwoTaxBreakdownRemoval[];
}

/**
 * Applies a step 2 reconciliation on the transaction of the caller: the replaced columns (through
 * the generated update services, which compute the delta), the replaced custom values (through the
 * value store), the snapshot and the `EXTRACTION_STEP_TWO_FIELDS_READ` trace commit together or not
 * at all. The worker passes the transaction of the move to `EXTRACTED`, so the writes and the move
 * share one fate. The trace is written last, so it only ever describes what was kept.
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
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-069
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-081
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-086
 */
@Injectable()
export class BusinessPartnerPortalExtractionStepTwoWriterService {
  constructor(
    private readonly updateHeaderService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    private readonly updatePositionService: BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdService,
    private readonly updateBreakdownService: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdService,
    private readonly deleteBreakdownService: BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdService,
    private readonly createPositionTaxService: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxService,
    private readonly updatePositionTaxService: BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdService,
    private readonly deletePositionTaxService: BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdService,
    @Inject(TOOLS_CUSTOM_FIELD_VALUE_STORE)
    private readonly customFieldValues: IToolsCustomFieldValueStore,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
  ) {}

  async main(
    invoiceId: string,
    reconciliation: BusinessPartnerPortalExtractionStepTwoReconciliation,
    handlerMeta: HandlerMeta,
    record: BusinessPartnerPortalExtractionStepTwoRecord = {
      review: null,
      isSnapshotChanged: false,
    },
  ): Promise<void> {
    const repositoryOptions: RepositoryOptions = handlerMeta.repositoryOptions!;
    const { writes, snapshot, entries, droppedLines, breakdownEntries, droppedTaxBreakdowns } =
      reconciliation;
    const hasReplaced = [...entries, ...breakdownEntries].some(
      (entry) => entry.outcome === BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_OUTCOME.REPLACED,
    );
    const isSnapshotWritten = (hasReplaced || record.isSnapshotChanged) && snapshot !== null;

    if (Object.keys(writes.header.fixed).length > 0 || isSnapshotWritten) {
      // `Object.assign`: the values are typed by the pure reconciliation (a number for a number
      // column, a `YYYY-MM-DD` text for a date), which no static type can express by code.
      const payload = Object.assign(
        { id: invoiceId },
        writes.header.fixed,
        isSnapshotWritten ? { extractedData: snapshot } : {},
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

    for (const write of record.lineTaxWrites ?? []) {
      await this.writeLineTax(write, handlerMeta);
    }

    const removals = record.taxBreakdownRemovals ?? [];
    const removedIds = new Set(removals.map(({ breakdownId }) => breakdownId));

    // A row about to be deleted is not updated first.
    for (const row of writes.taxBreakdowns.filter(
      ({ breakdownId }) => !removedIds.has(breakdownId),
    )) {
      await this.updateBreakdownService.main(
        Object.assign({ id: row.breakdownId }, row.fixed),
        undefined,
        handlerMeta,
      );
    }

    for (const { breakdownId } of removals) {
      await this.deleteBreakdownService.main(breakdownId, undefined, handlerMeta);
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

    await this.createTraceService.main(
      {
        id: uuid(),
        purchaseInvoiceHeaderId: invoiceId,
        eventType:
          BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.EXTRACTION_STEP_TWO_FIELDS_READ,
        accountId: null,
        detail: {
          fields: entries,
          droppedLines,
          taxBreakdowns: breakdownEntries,
          droppedTaxBreakdowns,
          removedTaxBreakdowns: removals,
          review: record.review,
        },
      },
      handlerMeta,
    );
  }

  /**
   * The amounts of a position and its tax row, through the generated services. A changed percentage
   * clears `taxId`, so the tax validation of `PROCESSING` matches the row with the catalog again.
   * Whatever changes, the tax row ends with the amount the validation computed from the resulting
   * position total and percentage, so it is never left stale.
   *
   * @rule BR-BPP-SUPPLIER-DOCUMENT-042
   */
  private async writeLineTax(
    {
      positionId,
      tax,
      columns,
      taxAmount,
      taxRowIds,
    }: BusinessPartnerPortalExtractionStepTwoLineTaxWrite,
    handlerMeta: HandlerMeta,
  ): Promise<void> {
    if (columns) {
      await this.updatePositionService.main({ id: positionId, ...columns }, undefined, handlerMeta);
    }

    if (!tax) {
      // Only the line amount changed: the tax row keeps its percentage and takes the new tax amount.
      if (taxAmount !== null && taxRowIds.length > 0) {
        await this.updatePositionTaxService.main(
          { id: taxRowIds[0]!, amount: taxAmount },
          undefined,
          handlerMeta,
        );
      }
      return;
    }

    if (tax.to === null) {
      for (const id of taxRowIds) {
        await this.deletePositionTaxService.main(id, undefined, handlerMeta);
      }
    } else if (taxRowIds.length > 0) {
      await this.updatePositionTaxService.main(
        { id: taxRowIds[0]!, percentage: tax.to, amount: taxAmount, taxId: null },
        undefined,
        handlerMeta,
      );
    } else {
      await this.createPositionTaxService.main(
        {
          id: uuid(),
          purchaseInvoicePositionId: positionId,
          percentage: tax.to,
          amount: taxAmount,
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
